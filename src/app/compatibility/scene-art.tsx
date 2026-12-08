import type { ReactNode } from "react";
import "./genre-scenes.css";
import type { SceneId } from "../../lib/compatibility/genre-scenes";

const ink = "#f3dbc0";

function Person({ x, y, color = ink }: { x: number; y: number; color?: string }) {
  return <g transform={`translate(${x} ${y})`} fill={color}><circle cy="-18" r="6" /><path d="M-8-10H8L13 10H-13Z" /><path d="M-6 8v13m12-13v13" stroke={color} strokeWidth="5" /></g>;
}

function House({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}><path d="M-84 0 0-40 84 0Z" fill="#5f3d40" /><path d="M-74 0H74V77H-74Z" fill="#f3debf" /><path d="M-30 77V19H30V77M-52 12v65m104-65v65" fill="none" stroke="#ba9680" strokeWidth="6" /><path d="M-65 12h16v22h-16zm115 0h16v22H50zM-11 38h22v39h-22z" fill="#67494a" /><path d="M-84 78H84m-75 5H-9" stroke="#c6a58d" strokeWidth="4" /></g>;
}

function Stars() {
  return <g fill="#c9c4e7">{[[38,36],[75,21],[105,69],[147,30],[185,53],[231,17],[260,47],[298,28],[343,18],[379,58],[414,33],[395,76],[226,88],[51,93]].map(([x,y]) => <circle key={x} cx={x} cy={y} r={x % 3 + 1} />)}</g>;
}

function Skyline() {
  return <path d="M0 140V95H22V74H52V109H76V63H107V110H128V92H156V120H182V77H213V111H232V88H266V129H291V68H318V102H350V81H378V119H405V91H440V140Z" fill="#382936" />;
}

function Mountains() {
  return <path d="M0 149 65 61 103 124 169 44 226 130 282 69 323 116 380 52 440 147V180H0Z" fill="#433747" />;
}

function drawScene({ id }: { id: SceneId }): { background: string; art: ReactNode } {
  switch (id) {
    case "space-pair":
      return { background: "#211f39", art: <><Stars /><path d="M20 0 108 120h224L420 0M12 148h416" fill="none" stroke="#9289ba" strokeWidth="4" /><path d="M0 148h440v32H0z" fill="#34304c" /><g className="scene-meet-left"><Person x={191} y={125} color="#e1ba9c" /><path d="M186 115h3v16h-7zm10 0h-3v16h7z" fill="#533c3c" /></g><g className="scene-meet-right"><Person x={243} y={125} color="#e8dded" /><path d="M237 107q6-11 12 0" fill="#603e45" /><circle cx="236" cy="108" r="4" fill="#603e45" /><circle cx="250" cy="108" r="4" fill="#603e45" /></g><path d="m200 126 20 7 14-7" stroke="#e2c3ba" strokeWidth="3" fill="none" /></> };
    case "time-car":
      return { background: "#32202b", art: <><Stars /><Skyline /><path d="M0 143h440v37H0z" fill="#211d26" /><path d="M0 160h440" stroke="#ab756b" strokeDasharray="30 15" strokeWidth="2" /><g className="scene-car"><path d="M24 124h44m-59 12h45m-15 12h37" stroke="#ed8962" strokeWidth="3" /><path d="m62 128 23-9 17-17h55l25 19 35 6 9 12-6 8H61z" fill="#d9cfbc" stroke="#33252a" strokeWidth="3" /><path d="m95 119 14-12h21v15zm43 3v-15h16l18 15z" fill="#69515a" /><circle cx="91" cy="146" r="11" fill="#211d26" /><circle cx="191" cy="146" r="11" fill="#211d26" /><path d="M65 119v-10h19m121 20h17" stroke="#ef9a69" strokeWidth="3" /></g></> };
    case "ring-gate":
      return { background: "#1d2539", art: <><Stars /><circle cx="220" cy="90" r="57" fill="#242f54" stroke="#998dcd" strokeWidth="2" /><g className="scene-portal"><circle cx="220" cy="90" r="45" fill="#504779" stroke="#d5c6ef" strokeWidth="5" /><ellipse cx="220" cy="90" rx="33" ry="17" fill="#7370a6" /></g><path className="scene-gate-ship" d="m132 113 39-23-9 25-32 6 10-9z" fill="#f0cfa4" /></> };
    case "notebook-house":
      return { background: "#aa777c", art: <><circle cx="330" cy="35" r="26" fill="#e1b79b" /><path d="M0 116Q91 88 174 119T440 105v75H0z" fill="#596252" /><House x={270} y={69} /><path d="M236 148h53l47 32H177z" fill="#a88a75" /><g className="scene-walk"><Person x={214} y={144} color="#362934" /></g><g className="scene-rain" stroke="#ead0c4" strokeWidth="1.5">{Array.from({length:22},(_,i) => <path key={i} d={`M${i*23} ${i%4*26}l-9 17m4 48-7 15`} />)}</g></> };
    case "train-platform":
      return { background: "#654953", art: <><circle cx="338" cy="78" r="41" fill="#d69777" /><path d="M0 127h440v53H0z" fill="#322b35" /><g className="scene-train"><rect x="20" y="61" width="255" height="77" rx="13" fill="#963f4a" /><path d="M36 101h220v8H36z" fill="#d59877" />{[50,101,152,203].map(x => <rect key={x} x={x} y="73" width="34" height="23" fill="#eed5b2" />)}<path d="M40 137h207" stroke="#211d26" strokeWidth="12" /></g><Person x={329} y={138} /></> };
    case "rooftop-dance":
      return { background: "#63435e", art: <><circle cx="333" cy="47" r="31" fill="#e3ae88" /><Skyline /><path d="M0 150h440v30H0z" fill="#2a2332" /><g className="scene-dancers"><Person x={205} y={127} /><Person x={236} y={127} color="#d38386" /><path d="m209 121 10 12 13-12" stroke="#e2b39c" strokeWidth="3" fill="none" /></g></> };
    case "hammer-stand":
      return { background: "#4d394d", art: <><circle cx="330" cy="60" r="43" fill="#a86970" /><Mountains /><path d="M0 150h440v30H0z" fill="#292437" /><Person x={290} y={118} color="#ab78a2" /><path d="m280 111 10 4 10-4 4 19h-28z" fill="#866653" /><path d="m302 120 12-5 4 11-11 7z" fill="#d8a56f" /><Person x={177} y={128} color="#b1c1d3" /><circle cx="159" cy="132" r="13" fill="#aa5560" stroke="#f2d5bc" strokeWidth="3" /><circle cx="159" cy="132" r="6" fill="#5b657e" /><path className="scene-lightning" d="m224 13-26 37h13l-27 34" fill="none" stroke="#ffdeaa" strokeWidth="4" /><g transform="translate(181 91)"><g className="scene-hammer"><path d="M0 19 8 3" stroke="#ddb8a0" strokeWidth="5" /><rect x="1" y="-3" width="24" height="10" rx="2" fill="#e7d7c8" /></g></g></> };
    case "roof-chase":
      return { background: "#514457", art: <><Stars /><Skyline /><path d="M0 123h135v57H0zm201-16h239v73H201z" fill="#2c2534" /><g className="scene-roof-run"><Person x={168} y={112} color="#e5b58d" /></g></> };
    case "bridge-jump":
      return { background: "#656478", art: <><Mountains /><path d="M0 140h153m120 0h167m-432 0v40m118-40v40m175-40v40m110-40v40" stroke="#d5a98d" strokeWidth="6" /><g className="scene-jump"><path d="m181 122 16-10h35l13 10 14 4v9h-80v-8z" fill="#b35956" /><circle cx="196" cy="135" r="6" fill="#25202a" /><circle cx="243" cy="135" r="6" fill="#25202a" /></g></> };
    case "door-shadow":
      return { background: "#2b2532", art: <><path d="M160 138V24h121v114" fill="#583948" /><path d="M182 136V42h76v94" fill="#af765d" /><path d="m179 137 80 0 85 43H111z" fill="#9b6654" /><g className="scene-shadow"><Person x={220} y={118} color="#2c2530" /></g><path d="M182 41h22v97h-22z" fill="#47303b" /></> };
    case "attic-light":
      return { background: "#292331", art: <><path d="m47 145 173-124 173 124H47z" fill="#553743" stroke="#b58b78" strokeWidth="3" /><path d="M98 145h244v35H98zM205 92h30v35h-30z" fill="#302533" /><path className="scene-attic" d="M207 94h26v31h-26zM211 125h18l32 55h-80z" fill="#e4aa69" /></> };
    case "grave-fog":
      return { background: "#30394a", art: <><circle cx="301" cy="45" r="29" fill="#abb6c0" /><path d="M0 129Q85 103 159 133T440 124v56H0z" fill="#292b3a" /><path d="M86 148v-32a14 14 0 0 1 28 0v32m58 0v-45a16 16 0 0 1 32 0v45m68-3v-31a12 12 0 0 1 24 0v31m44 11v-27a13 13 0 0 1 26 0v27" fill="#5d6373" /><g className="scene-fog" fill="#a5aeb6"><ellipse cx="164" cy="151" rx="156" ry="8" opacity=".45" /><ellipse cx="343" cy="166" rx="177" ry="10" opacity=".4" /></g></> };
    case "pie":
      return { background: "#6a4b48", art: <><path d="M0 139h440v41H0z" fill="#49343a" /><Person x={298} y={119} /><g className="scene-pie"><ellipse cx="211" cy="88" rx="23" ry="6" fill="#e9c096" /><path d="m191 88 5 8h30l5-8" fill="#ba7667" /></g><g className="scene-splatter" fill="#f4d8aa"><circle cx="305" cy="97" r="7" /><circle cx="317" cy="88" r="3" /><circle cx="320" cy="104" r="5" /></g></> };
    case "banana":
      return { background: "#776044", art: <><path d="M0 147h440v33H0z" fill="#44353a" /><path d="M213 150q10-15 18-2l8-6m-25 7-10-4" stroke="#f0c777" fill="none" strokeWidth="4" /><g className="scene-slip"><Person x={198} y={124} /></g></> };
    case "tophat":
      return { background: "#654555", art: <><path d="M0 149h440v31H0z" fill="#40303d" /><Person x={220} y={121} /><g className="scene-hat"><path d="M206 91v-19h29v19m-36 1h43" fill="#302435" stroke="#edcbb8" strokeWidth="3" /><path d="M208 87h25" stroke="#c3717a" strokeWidth="4" /></g></> };
    case "boulder":
      return { background: "#765345", art: <><path d="M80 147V73l40-35h194l44 35v74" fill="#94634e" stroke="#cf9a72" strokeWidth="5" /><path d="M130 144V83h180v61" fill="#4a3436" /><g className="scene-boulder"><circle cx="213" cy="109" r="36" fill="#a78670" stroke="#d2a58b" strokeWidth="4" /><path d="m187 104 15-18 19 6 14 22" fill="none" stroke="#756054" strokeWidth="3" /></g><g className="scene-temple-run"><Person x={289} y={128} /></g></> };
    case "rope-bridge":
      return { background: "#697278", art: <><Mountains /><path d="M0 128h90l23 52H0zm440-2h-90l-24 54h114z" fill="#5f4944" /><path d="M68 118q153 95 307 0M68 135q153 68 307 0" fill="none" stroke="#ddba9a" strokeWidth="3" /><g className="scene-bridge-leap"><Person x={212} y={129} /></g></> };
    case "dragon":
      return { background: "#554b68", art: <><circle cx="328" cy="52" r="29" fill="#deb19c" /><Mountains /><g className="scene-dragon"><path d="m126 80 41-27 18 22 32-27-6 31 25-9-13 12-32 4-11 13-25-15z" fill="#c77976" stroke="#362c43" strokeWidth="3" /><path d="m190 83-28-13-28-32 40 17" fill="#a4576a" /></g></> };
    case "detective":
      return { background: "#4a474b", art: <><path d="M61 136h318v44H61z" fill="#302b32" /><path d="m167 125 39-52 67 37-39 52z" fill="#e4c4a7" /><path d="m198 108 43 24m-50-13 43 24" stroke="#8f6355" strokeWidth="3" /><g className="scene-magnifier" fill="none" stroke="#e3b383" strokeWidth="6"><circle cx="221" cy="99" r="25" /><path d="m239 117 27 28" /></g></> };
    case "safe":
      return { background: "#454b57", art: <><rect x="151" y="31" width="138" height="121" rx="5" fill="#68707a" stroke="#b5a297" strokeWidth="4" /><rect x="169" y="48" width="102" height="87" fill="#444755" stroke="#958a88" strokeWidth="2" /><g className="scene-safe-dial"><circle cx="220" cy="91" r="22" fill="#917e83" stroke="#d4baa8" strokeWidth="4" /><path d="M220 71v13m-19 8h12m15 0h12m-20 7v13" stroke="#ead5bc" strokeWidth="2" /></g></> };
    case "footprints":
      return { background: "#504b5b", art: <><path d="m166 180 53-148 54 148z" fill="#655d6e" />{[0,1,2,3,4].map(i => <g key={i} className="scene-footprint" style={{ animationDelay: `${i*.16}s` }} transform={`translate(${208+(i%2)*23} ${149-i*19}) rotate(${i%2?18:-21})`} fill="#2b2637"><ellipse ry="8" rx="4.5" /><rect x="-3" y="7" width="6" height="5" rx="1" /></g>)}</> };
    case "paper-plane":
      return { background: "#567689", art: <><path d="M20 42q19-22 53-5 12-18 32 0h25m148 78q25-25 52-7 21-14 45 4h28" stroke="#b7aeb0" strokeWidth="4" fill="none" /><g className="scene-paper"><path d="m161 102 101-39-47 60-14-17-19 12 4-22z" fill="#f0dcc0" /><path d="m187 97 75-34-61 44" fill="none" stroke="#9f7f75" strokeWidth="2" /></g></> };
    case "lanterns":
      return { background: "#4b3c62", art: <><Stars />{[[153,102],[210,132],[269,93],[315,128]].map(([x,y],i) => <g key={x} transform={`translate(${x} ${y})`}><g className="scene-lantern" style={{ animationDelay:`${i*.09}s` }}><path d="M-9-11H9L12 5 7 12H-7L-12 5z" fill="#eeb682" /><path d="M-6 9H6" stroke="#ba6764" strokeWidth="3" /></g></g>)}</> };
    case "toy-rocket":
      return { background: "#484869", art: <><Stars /><path d="M0 151q220-32 440 0v29H0z" fill="#3b334e" /><g className="scene-rocket"><path d="M220 57q-21 19-17 51h34q4-32-17-51" fill="#eee0cd" /><path d="m205 94-13 22 16-6m27-16 13 22-16-6" fill="#cd7a76" /><circle cx="220" cy="87" r="7" fill="#627e9e" /><path d="m212 111 8 24 8-24" fill="#eeb580" /></g></> };
    case "curtain":
      return { background: "#3e2b39", art: <><path d="m198 18-55 141h154L242 18z" fill="#8c6961" /><Person x={220} y={127} /><path className="scene-curtain-left" d="M0 0h193v150q-72-23-193 4z" fill="#8e4458" /><path className="scene-curtain-right" d="M247 0h193v154q-121-27-193-4z" fill="#8e4458" /></> };
    case "letter":
      return { background: "#78605d", art: <><path d="M0 126h440v54H0z" fill="#534146" /><rect x="157" y="91" width="126" height="63" fill="#b79780" /><g className="scene-letter"><path d="M170 66h100v62H170z" fill="#f2dcbf" /><path d="M184 84h70m-70 12h59m-59 12h65" stroke="#9a766d" strokeWidth="2" /></g><path d="m157 115 63 29 63-29v39H157z" fill="#c2a28b" /></> };
  }
}

export function SceneArt({ id }: { id: SceneId }) {
  const { background, art } = drawScene({ id });
  return <svg aria-hidden="true" className="genre-scene-art" viewBox="0 0 440 180" style={{ background }}>{art}</svg>;
}
