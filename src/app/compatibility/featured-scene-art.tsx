import { useId } from "react";
import type { SceneId } from "../../lib/compatibility/genre-scenes";

export const filmTitles: Partial<Record<SceneId, string>> = {
  "space-pair": "The Empire Strikes Back",
  "notebook-house": "The Notebook",
  "hammer-stand": "Avengers: Endgame",
  "time-car": "Back to the Future",
};

export function FeaturedSceneArt({ id }: { id: SceneId }) {
  const uid = useId();
  const sky = `${uid}-sky`;
  const light = `${uid}-light`;
  const palette = {
    "space-pair": ["#071726", "#254351", "#c68a56"],
    "notebook-house": ["#2f4b51", "#9ea295", "#e7bb79"],
    "hammer-stand": ["#211d32", "#633b49", "#e6aa74"],
    "time-car": ["#0c142c", "#283556", "#ffd386"],
  };
  if (!(id in palette)) return null;
  const [top, bottom, glow] = palette[id as keyof typeof palette];

  return (
    <svg className="genre-scene-art featured-scene" aria-hidden="true" viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={sky} x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <radialGradient id={light}><stop stopColor={glow} stopOpacity=".85" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
      </defs>
      <path d="M0 0h640v300H0z" fill={`url(#${sky})`} />
      {id === "space-pair" && <>
        <ellipse cx="363" cy="113" rx="230" ry="143" fill={`url(#${light})`} opacity=".48" />
        <path d="M0 0h133l77 67-24 233H0zM640 0H506l-67 62 22 238h179z" fill="#17232a" />
        <path d="m2 48 114-24 54 58-18 160L0 269m640-223L522 20l-58 67 18 153 158 31M197 0l21 66h225l35-66" fill="none" stroke="#526166" strokeWidth="5" />
        <path d="M22 124h102v70H22zm496-6h106v76H518z" fill="#0e1c25" />
        <path d="M36 139h51m-51 18h72m433-20h60m-57 20h39" stroke="#748b81" strokeWidth="3" />
        {[40,55,72,548,564,581,599].map((x, i) => <rect key={x} x={x} y={174} width="7" height="4" rx="1" fill={i % 2 ? "#c9956c" : "#82b2a3"} />)}
        <path d="M204 74h249v150H204z" fill="#b47c4d" opacity=".16" /><path d="M238 79v145m23-144v117m150-118v151m24-153v111" stroke="#9d8472" strokeWidth="5" opacity=".55" />
        <g className="scene-meet-left">
          <path d="M199 300l14-79 41-32 26 1 40 19 23 33-10 58z" fill="#283029" />
          <path d="m246 215 10-20 36 3 10 29-6 73h-47z" fill="#c5ac89" />
          <path d="M268 198v-21l-12-18-2-36 21-25 34 4 12 16-3 20 11 13-13 5 1 16-15 11v19z" fill="#bd8d70" />
          <path d="M255 151l-8-19 3-21 17-22 33 1 20 15 2 16-16-8-21 8-9 26-12-4-3 18z" fill="#3b2d27" />
          <path d="M197 298l11-66 39-30 8 21-16 75m68-92 13 5 25 38-10 51h-39z" fill="#332e29" />
          <path d="m279 159 6 9 14 2" stroke="#865e4b" strokeWidth="2" fill="none" />
        </g>
        <g className="scene-meet-right">
          <path d="M345 300l-5-57 14-39 31-13 43 5 39 30 18 74z" fill="#dbd1b4" />
          <path d="m381 194 4-22-22-7-6-15 5-10-5-9 9-7 4-22 23-12 22 8 15 23-6 33-19 23 3 20z" fill="#c49779" />
          <path d="M369 123l1-22 20-16 24 2 19 16 6 24-17 40-11-9 4-20-11-27-17-7z" fill="#52372c" />
          <path d="M414 98c25-16 47 6 36 25-9 15-28 17-39 8" fill="#5e4234" /><path d="M427 98q21-2 20 15m-18-7q14-2 14 9m-14 7q8-6 14-3" fill="none" stroke="#8c6046" strokeWidth="2" />
          <path d="m353 216 26-22 14 4 10 18 17-21 33 18 13 22-38-12-15 77h-44z" fill="#e2d8bb" />
          <path d="m375 238 24 3m-26 11 26 3m-28 11 27 3" stroke="#ab9c80" strokeWidth="2" />
        </g>
      </>}
      {id === "notebook-house" && <>
        <ellipse cx="342" cy="91" rx="270" ry="165" fill={`url(#${light})`} opacity=".33" />
        <path d="M0 173q100-70 193-32 83-15 150-12 123-48 297 43v128H0z" fill="#3a5250" />
        <path d="M0 212q154-69 298-23 150-24 342-7v118H0z" fill="#65766a" />
        <path d="m318 209 47-2 97 93H211z" fill="#b7aa8e" /><path d="m341 213 11 1 85 86H254z" fill="#c4b99e" />
        <g stroke="#685b55" strokeWidth="2">
          <path d="M89 168h85v51H89zm392-4h74v55h-74z" fill="#ceccb8" /><path d="m83 168 48-29 50 29zm391-4 43-27 44 27z" fill="#514747" />
          <path d="M151 113h346v102H151z" fill="#ded9bd" /><path d="m137 113 80-57h224l70 57z" fill="#57514e" />
          <path d="m155 106 64-42h220l56 42" fill="none" stroke="#857769" />
          <path d="M184 121h280v80H184z" fill="#c6c3ae" />
          <path d="m236 118 87-44 87 44z" fill="#eeead3" stroke="#8b7b6a" strokeWidth="3" />
          <path d="M199 173h249v30H199z" fill="#b6a995" />
          <path d="M305 158h36v48h-36z" fill="#735e52" /><path d="M312 162h22v23h-22z" fill="#c9a575" />
          {[210,251,373,414].map((x) => <g key={x}><rect x={x} y="131" width="21" height="29" fill="#69807a" /><path d={`M${x+10} 132v27m-9-14h18`} stroke="#e4dac0" /></g>)}
          {[211,258,296,351,389,435].map((x) => <path key={x} d={`M${x} 119h8v84h-8z`} fill="#f0ead2" stroke="#a89d87" />)}
          <path d="M185 206h278l8 7H177zm-19 10h315l9 6H157z" fill="#c7baa4" />
        </g>
        <path d="M0 87q53-56 102-25-25 21-47 30l16 89-23 62H0zm640-8q-55-42-107-13l45 27-14 96 23 44h53z" fill="#233d3e" />
        <g className="scene-walk">
          <path d="m195 300 4-30 15-16 16 1 15 17 7 28z" fill="#38383b" />
          <path d="M212 257v-18l5-11 13-1 7 10-3 21z" fill="#a08777" />
          <path d="m210 247-5-8 4-9 7-6 13 1 9 7 1 10-8-5-9-1-6 5-2 11z" fill="#322e31" />
          <path d="m204 269 14-12 12 2 13 13-4 28h-27z" fill="#4d5151" />
        </g>
        <g className="scene-rain" stroke="#dce3d8" strokeWidth="1.1">{Array.from({length:38}, (_,i) => <path key={i} d={`M${i*18} ${(i*47)%260}l-11 27`} />)}</g>
      </>}
      {id === "hammer-stand" && <>
        <ellipse cx="353" cy="79" rx="234" ry="155" fill={`url(#${light})`} opacity=".58" />
        <path d="M0 217 61 162l70 43 69-72 70 75 81-47 58 46 81-67 150 64v96H0z" fill="#412e41" />
        <path d="M0 257l74-38 96 19 96-19 70 30 163-31 141 26v56H0z" fill="#322739" />
        <path d="m31 272 69-16m78 24 55-16m159 30 62-24m70 16 61-15" fill="none" stroke="#6a4d53" strokeWidth="4" />
        <path d="m388 300 18-81 25-38 27-21 44 3 36 27 41 64 12 46z" fill="#57414c" />
        <path d="m445 164 2-26 2-23 14-18 29-1 17 16-1 32-15 27z" fill="#a37d8f" />
        <path d="m448 137 4-24 11-15 29-2 17 16 1 16-12-5-10-10-18 4-12 22zM434 173l22-15 39 6 31 16-13 23-19-9-26 6-24-10-13 9z" fill="#c2a36e" />
        <path d="m470 145 2 9m7-11 2 13m6-15 1 13" stroke="#6e535f" strokeWidth="1.5" />
        <path d="m537 235 25-23 17 14 7 20-24 21z" fill="#b08c59" /><circle cx="563" cy="235" r="4" fill="#e8aa93" /><circle cx="572" cy="230" r="3" fill="#b7a8c4" />
        <path d="m170 300 20-70 29-35 42 3 31 33 23 69z" fill="#394761" /><path d="m203 206 34 11 30-14 6 29-26 10-32-3z" fill="#62758d" />
        <path d="M224 190l-7-12 2-31 15-13 23 4 13 16-3 25-14 16z" fill="#c2a085" />
        <path d="m218 170-4-17 9-16 21-7 19 9 8 17-8 6-9-6-24 1-4 15z" fill="#43536c" /><path d="m240 150 5-10 6 10m-9-3h7" fill="none" stroke="#e9dbc5" strokeWidth="1.6" />
        <path d="m242 216 4 7 9 1-7 6 2 8-8-4-7 4 1-8-6-6 8-1z" fill="#e5d5b7" />
        <g transform="translate(182 254)"><circle r="42" fill="#944f56" stroke="#302736" strokeWidth="4" /><circle r="33" fill="#d6c1a9" /><circle r="25" fill="#a55960" /><circle r="16" fill="#42536c" /><path d="m0-11 3 7 8 1-6 5 2 8L0 6l-7 4 2-8-6-5 8-1z" fill="#e5d9bd" /></g>
        <path d="m265 217 23-11 15-52 12 2-9 63-26 23z" fill="#64798c" />
        <path className="scene-lightning" d="m342 8-18 28 11 6-29 37 13 2-17 25" fill="none" stroke="#f7d7a6" strokeWidth="4" />
        <g transform="translate(304 144)"><g className="scene-hammer"><path d="m1 13 10-34" stroke="#755748" strokeWidth="8" /><path d="m-9-36 41 10-5 21-40-10z" fill="#c7c2b9" stroke="#675c64" strokeWidth="2" /><path d="m-9-36 9-5 40 10-8 5z" fill="#ece0c9" /></g></g>
      </>}
      {id === "time-car" && <>
        <ellipse cx="430" cy="129" rx="242" ry="132" fill={`url(#${light})`} opacity=".30" />
        <path d="M0 170v-42h88v42m20 0v-57h86v57m300 0v-55h87v55m20 0v-40h39v40" fill="#172138" />
        <path d="M403 170V95h13V70h53v25h12v75z" fill="#3a3856" /><path d="m408 70 34-24 33 24z" fill="#5a4d63" /><circle cx="443" cy="83" r="11" fill="#d4b79d" /><path d="M443 76v7l5 2" fill="none" stroke="#59485d" strokeWidth="2" />
        <path d="M0 181h640v119H0z" fill="#171b2b" /><path d="M0 224h640m-640 47h640" stroke="#525168" strokeWidth="3" />
        <g className="scene-car">
          <path d="M19 228h157m-174 24h160M37 273h195" stroke="#cf613c" strokeWidth="6" /><path d="M31 230h122m-78 45h183" stroke="#f7b471" strokeWidth="2" />
          <path d="m163 212 20-18 43-7 47-50 91 4 64 52 101 12 16 24-14 20H159z" fill="#a8a6b2" stroke="#252735" strokeWidth="6" />
          <path d="m237 185 43-42 81 4 57 43z" fill="#2f394b" /><path d="m292 148-17 41m64-42 10 43m-111-5 166 6" stroke="#929ba8" strokeWidth="3" />
          <path d="m185 197 47-10-8 21-45 7zm244-2 95 13 7 10-92-4z" fill="#d4c9bb" />
          <path d="M168 223h370l-7 21H162z" fill="#777685" /><path d="M164 225h83m58 0h129m60 0h41" stroke="#cfbeae" strokeWidth="2" />
          <path d="M177 225v-26l-24-12v-18h25v-11h18v31l29 8m-70 6 25 4" stroke="#4e4f60" strokeWidth="7" fill="none" /><path d="m151 171 20 3 12 11" stroke="#bc7763" strokeWidth="3" fill="none" />
          <path d="M504 212h28l6 9h-34z" fill="#f5d5a4" /><path d="M169 215h23v8h-23z" fill="#d45b56" />
          {[236,463].map((x) => <g key={x} transform={`translate(${x} 241)`}><circle r="24" fill="#20212f" /><circle r="14" fill="#9c96a3" /><circle r="7" fill="#686780" /></g>)}
          <path d="m187 176-18-18 11-6-24-21m338 64 37-18-7-9 41-13" fill="none" stroke="#9cc7e6" strokeWidth="3" />
        </g>
      </>}
    </svg>
  );
}
