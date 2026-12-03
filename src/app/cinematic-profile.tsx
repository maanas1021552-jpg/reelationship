const films = [
  { title: "The Last Train", artwork: "train" },
  { title: "City of Glass", artwork: "city" },
  { title: "Midnight Noodles", artwork: "noodles" },
  { title: "After the Dusk", artwork: "dusk" },
];

export function CinematicProfile() {
  return (
    <article className="profile-card" aria-label="Sample cinematic profile for Maya">
      <header className="profile-header">
        <span className="avatar" aria-hidden="true">M</span>
        <div>
          <h3>Maya, 28</h3>
          <p>Fictional profile</p>
        </div>
      </header>
      <h4 className="eyebrow">Top four films</h4>
      <ul className="poster-grid">
        {films.map(({ title, artwork }) => (
          <li key={title}>
            <div className={`poster poster-${artwork}`} aria-hidden="true" />
            <p>{title}</p>
          </li>
        ))}
      </ul>
      <ul className="tags" aria-label="Favorite genres">
        <li>Romance</li><li>Sci-fi</li><li>Indie drama</li>
      </ul>
      <blockquote>“Give me a quiet ending that stays with me for days.”</blockquote>
    </article>
  );
}
