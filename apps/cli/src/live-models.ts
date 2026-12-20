// SPDX-License-Identifier: LicenseRef-SUL-1.0
/**
 * The model of a live run: the settings from the command line, the environment and the game; the actors a model
 * plays; and the model as the manifest names it. `live.ts` hands them to the kernel and the drivers.
 */
import { readFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import type { RunManifest } from "@swarmtales/contracts";
import { createModelSource, createProviderRegistry, REQUEST_TIMEOUT_MS, resolveModelSettings, type KeyBroker, type ModelSettings, type ModelSource } from "@swarmtales/models";
import type { ResolvedGame } from "@swarmtales/sdk";
import { Type } from "typebox";
import { Parse } from "typebox/value";
import { actorModels, type ActorModels } from "./director-models.ts";
import type { LiveInput } from "./live.ts";

const Pinned = Type.Object(
	{ dependencies: Type.Object({ "@earendil-works/pi-ai": Type.String({ description: "The exact version of the provider library" }) }, { description: "The dependencies of the models package" }) },
	{ description: "The `package.json` of the models package, as far as the price table is named from it" },
);

/** The model of an actor as the manifest names it. @public */
export type ManifestModel = NonNullable<RunManifest["actors"][number]["model"]>;

// The price table that computes the cost: the provider library at the version the models package pins.
function pricing(): string {
	const raw: unknown = JSON.parse(readFileSync(findPackageJSON("@swarmtales/models", import.meta.url) ?? "", "utf8"));
	return `pi-ai@${Parse(Pinned, raw).dependencies["@earendil-works/pi-ai"]}`;
}

/**
 * The actors a model plays: neither the Human Hand nor the script, which is no model actor (P483).
 *
 * @param actor - An actor of the game.
 * @returns Whether a model plays it.
 */
export const modelled = ({ kind }: { readonly kind: string }): boolean => kind !== "human" && kind !== "script";

/**
 * The model of an actor as the manifest names it.
 *
 * @param settings - The settings the actor's model resolved to.
 * @returns Its provider, requested and resolved ids, params and price table.
 */
export function modelOf(settings: ModelSettings): ManifestModel {
	const params = { temperature: "provider-default", topP: "provider-default", maxOutputTokens: settings.maxOutputTokens, thinking: settings.thinking } as const;
	return { provider: settings.provider, requestedId: settings.requestedId, resolvedId: settings.modelId, params, pricing: pricing() };
}

/**
 * The model of the run: command line, then environment, then the game; a Director's by `actorModels`. `SWT-X001`
 * when a provider has no key, also with a source of the caller's.
 *
 * @param input - The live input, for the overrides, the environment and a scripted source.
 * @param game - The resolved game.
 * @param broker - The key broker, which checks every provider's key.
 * @returns The settings, the source and the model of every actor.
 */
export function settingsOf(input: LiveInput, game: ResolvedGame, broker: KeyBroker): { readonly settings: ModelSettings; readonly source: ModelSource; readonly actors: ActorModels } {
	const registry = createProviderRegistry();
	const overrides = { ...(input.provider === undefined ? {} : { provider: input.provider }), ...(input.modelId === undefined ? {} : { modelId: input.modelId }), ...(input.thinking === undefined ? {} : { thinking: input.thinking }) };
	const env = { ...(input.env.SWT_PROVIDER === undefined ? {} : { SWT_PROVIDER: input.env.SWT_PROVIDER }), ...(input.env.SWT_MODEL === undefined ? {} : { SWT_MODEL: input.env.SWT_MODEL }) };
	const settings = resolveModelSettings(overrides, env, game.data.model, registry);
	broker.auth(settings.provider);
	const make = (chosen: ModelSettings): ModelSource => {
		broker.auth(chosen.provider);
		return input.source ?? createModelSource(chosen, registry, broker);
	};
	const actors = actorModels(game, input.directorModels ?? {}, { settings, source: input.source ?? createModelSource(settings, registry, broker) }, make, registry);
	const { source } = actors;
	// `SWT-X007` comes from `bind`: every actor a model plays is bound once here and the binding dropped, so a model without a price is refused before the run folder exists.
	for (const actor of game.definition.actors.filter(modelled)) source.bind(actor.id, { maxOutputTokens: settings.maxOutputTokens, timeoutMs: REQUEST_TIMEOUT_MS });
	return { settings, source, actors };
}
