import { LocaleTags } from './_locales'
import styles from './tags.module.css'

/** Names one after the other, each read the way it is written, on as many lines as they take. */
export const Names = ({ people }: { people: readonly { username: string; person: string }[] }) =>
  people.map(({ username, person }, at) => (
    <span key={username} className={styles.name}>
      {at > 0 ? <LocaleTags.Comma /> : null}
      <bdi>{person}</bdi>
    </span>
  ))

/** The same of people some of whom aren't named: those are counted. */
export function NamesOrCount({ people }: { people: readonly { person: string | null }[] }) {
  const named = people.flatMap(({ person }, at) => (person === null ? [] : [{ username: String(at), person }]))
  const others = people.length - named.length
  return (
    <>
      <Names people={named} />
      {others > 0 ? (
        <>
          {named.length > 0 ? <LocaleTags.Comma /> : null}
          <LocaleTags.Unnamed count={others} />
        </>
      ) : null}
    </>
  )
}
