import previous from './library.json';
import reference from './figma-reference.json';

export const { textStyles, effectStyles } = reference;
export const definitions = new Map(reference.variables.map(variable => [variable.id, variable]));
export const libraryValue = id => reference.bindings.find(binding => binding.id === id && binding.scope === 'Library')?.value;
const styleNames = new Set([...textStyles, ...effectStyles].map(style => style.name));
const bindingsByName = new Map();
for (const binding of reference.bindings) {
  if (!bindingsByName.has(binding.name)) bindingsByName.set(binding.name, []);
  bindingsByName.get(binding.name).push(binding);
}

export const tokens = previous.tokens.map(token => ({
  ...token,
  bindings: bindingsByName.get(token.name) ?? [],
  previousValues: token.values,
  status: styleNames.has(token.name) ? 'Named style' : 'Unmapped',
}));
const previousNames = new Set(tokens.map(token => token.name));
for (const [name, bindings] of bindingsByName) {
  if (!previousNames.has(name)) tokens.push({ name, values: {}, bindings });
}

for (const token of tokens) {
  if (!token.bindings.length) continue;
  token.status = 'Observed variable';
  // The reusable library comes first. Keep conflicting screen values and their IDs.
  token.values = {};
  for (const { value, node } of token.bindings) {
    (token.values[String(value)] ??= []).push(node);
  }
}
