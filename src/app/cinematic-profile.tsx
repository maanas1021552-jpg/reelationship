import Image from "next/image";
import { Reveal } from "./scroll-motion";

const films = [
  { title: "His Girl Friday", year: 1940, poster: "friday" },
  { title: "The General", year: 1926, poster: "general" },
  { title: "Night of the Living Dead", year: 1968, poster: "night" },
  { title: "The Kid", year: 1921, poster: "kid" },
];

export function CinematicProfile({ feature = false }: { feature?: boolean }) {
  const FilmStrip = feature ? "ol" : PreviewFilmStrip;

  return (
    <article className={feature ? "sample-profile sample-profile-feature" : "sample-profile"} aria-label="Sample cinematic profile for Maya">
      <header className="sample-profile-heading">
        <h2>Maya, 28</h2>
        <p>Sample profile</p>
      </header>
      <FilmStrip className="sample-film-strip" aria-label="Maya’s top four films">
        {films.map(({ title, year, poster }) => (
          <li key={poster}>
            <div className="sample-poster" data-film-frame={feature ? "" : undefined}>
              <Image src={`/posters/${poster}.jpg`} alt="" fill loading={feature ? "eager" : "lazy"} sizes="(max-width: 480px) 38vw, (max-width: 820px) 22vw, 150px" />
            </div>
            <p>{title}</p>
            <span>{year}</span>
          </li>
        ))}
      </FilmStrip>
      <blockquote>“Give me a quiet ending that stays with me for days.”</blockquote>
    </article>
  );
}

function PreviewFilmStrip(props: React.ComponentProps<"ol">) {
  return <Reveal as="ol" className={props.className} aria-label={props["aria-label"]} stagger>{props.children}</Reveal>;
}
