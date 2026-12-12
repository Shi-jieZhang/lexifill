export type IconName = "book" | "list" | "pen" | "download" | "arrow" | "search" |
  "plus" | "close" | "trash" | "palette" | "printer" | "check";

export function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true"><use href={`./assets/icons.svg#${name}`} /></svg>;
}
