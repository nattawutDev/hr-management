import { Fragment } from "react"

/**
 * A person's name that may take a second line, broken between the first name and the surname and never inside either:
 * Thai has no spaces to break at, so the browser would cut a long surname anywhere ("วงศ์ทอง / ดี").
 */
export function PersonName({ name }: { name: string }) {
  return name.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i ? " " : null}
      <span className="whitespace-nowrap">{word}</span>
    </Fragment>
  ))
}

/** A line that is a person in one row and something else in the next: a task's subject, a bar's label. */
export function NameOrText({ text }: { text: string }) {
  return /^(นาย|นาง|นางสาว)\S+ \S+$/.test(text) ? <PersonName name={text} /> : text
}
