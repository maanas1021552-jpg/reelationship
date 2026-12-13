import Image from "next/image";

const films = [
  { title: "His Girl Friday", year: 1940, poster: "friday" },
  { title: "The General", year: 1926, poster: "general" },
  { title: "Night of the Living Dead", year: 1968, poster: "night" },
  { title: "The Kid", year: 1921, poster: "kid" },
];

export function CinematicProfile({ eager = false }: { eager?: boolean }) {
  return (
    <article className="sample-profile" aria-label="Sample cinematic profile for Maya">
      <header className="sample-profile-heading">
        <p>Sample profile</p>
        <h2>Maya, 28</h2>
      </header>
      <FavoriteFilms eager={eager} />
      <blockquote>“Give me a quiet ending that stays with me for days.”</blockquote>
    </article>
  );
}

export function FavoriteFilms({ eager = false }: { eager?: boolean }) {
  return (
    <ol className="sample-film-strip" aria-label="Maya’s top four films">
      {films.map(({ title, year, poster }) => (
        <li key={poster}>
          <div className="sample-poster">
            <Image
              src={`/posters/${poster}.jpg`}
              alt=""
              fill
              loading={eager ? "eager" : "lazy"}
              sizes="(max-width: 560px) 45vw, (max-width: 900px) 23vw, 150px"
            />
          </div>
          <p>{title}</p>
          <span>{year}</span>
        </li>
      ))}
    </ol>
  );
}
