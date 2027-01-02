export const SectionHeading = ({ title, description, number, align = 'left' }: {
  title: string; description?: string; number?: string; align?: 'left' | 'center';
}) => (
  <div className={`section-heading ${align === 'center' ? 'centered' : ''}`}>
    <div className="section-heading-title">
      {number && <span className="section-number mono">{number} /</span>}
      <h2>{title}</h2>
    </div>
    {description && <p>{description}</p>}
  </div>
);
