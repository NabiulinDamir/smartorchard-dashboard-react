export default function Icon({ name, size = 24 }) {
  return <span className={`icon icon-${name}`} aria-hidden="true">{name}</span>;
}