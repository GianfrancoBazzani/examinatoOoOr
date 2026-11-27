// The letter of an option: the letters follow the order of the options in the
// exam document (spec 16.2). A question has at most 10 options: A to J.
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}
