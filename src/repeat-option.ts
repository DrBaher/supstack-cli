import { InvalidArgumentError, Option } from 'commander';

/** Flags whose values are safety inputs: commander keeps only the last of a repeat, so one value would be lost unsaid. */
const LISTS = /--(goals|conditions|medications|current-supplements) </;
const ONCE = /--(medication|route|formulation|supplement) </;

export function optionFor(
  flags: string,
  description: string,
  defaultValue?: string | boolean | string[],
): Option {
  const option = new Option(flags, description);
  if (defaultValue !== undefined) option.default(defaultValue);
  if (LISTS.test(flags)) {
    // A repeated list flag adds to the list.
    option.argParser((value: string, previous?: string) =>
      previous && previous !== defaultValue ? `${previous},${value}` : value,
    );
  } else if (ONCE.test(flags)) {
    option.argParser((value: string, previous?: string) => {
      if (previous !== undefined && previous !== defaultValue && previous !== value) {
        throw new InvalidArgumentError(
          `It was given twice, with "${previous}" and "${value}". Run the command once for each.`,
        );
      }
      return value;
    });
  }
  return option;
}
