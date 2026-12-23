export default function Logo({ as: Tag = 'div', ...props }) {
  return (
    <Tag className="logo" {...props}>
      <span className="logo-icon" aria-hidden="true">S.</span>
      SNAPSTRIP
    </Tag>
  );
}
