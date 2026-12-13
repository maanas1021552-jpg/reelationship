// IMDb Top 250 snapshot dated 2026-12-12, limited to ranks 1–200.
// Source: https://github.com/crazyuploader/IMDb-Top-50/blob/375c06a001db093fbb6548135a1caec5bf83c1b0/data/top250/movies.json
// IDs resolved by IMDb ID via TMDB Find. The effect and palette are reelationship's own.
export const chartFilmLooks = [
  [278, "iris", "rain"],                 // 1. The Shawshank Redemption
  [238, "curtain", "wine"],              // 2. The Godfather
  [155, "shutter", "steel"],             // 3. The Dark Knight
  [240, "curtain", "sepia"],             // 4. The Godfather Part II
  [122, "horizon", "bronze"],            // 5. The Lord of the Rings: The Return of the King
  [389, "shutter", "silver"],            // 6. 12 Angry Men
  [424, "iris", "silver"],               // 7. Schindler's List
  [120, "ink", "forest"],                // 8. The Lord of the Rings: The Fellowship of the Ring
  [680, "shutter", "carmine"],           // 9. Pulp Fiction
  [121, "horizon", "rain"],              // 10. The Lord of the Rings: The Two Towers
  [429, "horizon", "sand"],              // 11. The Good, the Bad and the Ugly
  [13, "ribbon", "sky"],                 // 12. Forrest Gump
  [27205, "fold", "steel"],              // 13. Inception
  [550, "shutter", "pink"],              // 14. Fight Club
  [1891, "orbit", "ice"],                // 15. The Empire Strikes Back
  [603, "scan", "phosphor"],             // 16. The Matrix
  [157336, "orbit", "space"],            // 17. Interstellar
  [769, "curtain", "carmine"],           // 18. GoodFellas
  [510, "horizon", "forest"],            // 19. One Flew Over the Cuckoo's Nest
  [807, "scan", "bronze"],               // 20. Se7en
  [1585, "shutter", "silver"],           // 21. It's a Wonderful Life
  [274, "fold", "rust"],                 // 22. The Silence of the Lambs
  [857, "shutter", "bronze"],            // 23. Saving Private Ryan
  [346, "ink", "silver"],                // 24. Seven Samurai
  [497, "iris", "forest"],               // 25. The Green Mile
  [598, "fold", "rust"],                 // 26. City of God
  [637, "fold", "gold"],                 // 27. Life Is Beautiful
  [280, "scan", "steel"],                // 28. Terminator 2: Judgment Day
  [105, "shutter", "voltage"],           // 29. Back to the Future
  [11, "orbit", "bronze"],               // 30. Star Wars
  [98, "horizon", "bronze"],             // 31. Gladiator
  [129, "ribbon", "jade"],               // 32. Spirited Away
  [423, "horizon", "sepia"],             // 33. The Pianist
  [496243, "fold", "lichen"],            // 34. Parasite
  [414419, "shutter", "gold"],           // 35. Kill Bill: The Whole Bloody Affair
  [12477, "ribbon", "pink"],             // 36. Grave of the Fireflies
  [14537, "shutter", "silver"],          // 37. Harakiri
  [8587, "horizon", "sand"],             // 38. The Lion King
  [539, "shutter", "silver"],            // 39. Psycho
  [1422, "shutter", "wine"],             // 40. The Departed
  [244786, "scan", "bronze"],            // 41. Whiplash
  [1124, "iris", "bronze"],              // 42. The Prestige
  [73, "horizon", "forest"],             // 43. American History X
  [569094, "ribbon", "voltage"],         // 44. Spider-Man: Across the Spider-Verse
  [11216, "iris", "sepia"],              // 45. Cinema Paradiso
  [101, "fold", "rust"],                 // 46. Léon: The Professional
  [289, "fold", "silver"],               // 47. Casablanca
  [77338, "fold", "gold"],               // 48. The Intouchables
  [629, "scan", "steel"],                // 49. The Usual Suspects
  [68718, "shutter", "bronze"],          // 50. Django Unchained
  [348, "scan", "lichen"],               // 51. Alien
  [567, "fold", "violet"],               // 52. Rear Window
  [3082, "shutter", "silver"],           // 53. Modern Times
  [335, "horizon", "rust"],              // 54. Once Upon a Time in the West
  [10681, "orbit", "rust"],              // 55. WALL·E
  [28, "horizon", "rust"],               // 56. Apocalypse Now
  [901, "shutter", "silver"],            // 57. City Lights
  [299536, "orbit", "ice"],              // 58. Avengers: Infinity War
  [77, "scan", "lichen"],                // 59. Memento
  [693134, "horizon", "sand"],           // 60. Dune: Part Two
  [85, "horizon", "bronze"],             // 61. Raiders of the Lost Ark
  [324857, "ribbon", "pink"],            // 62. Spider-Man: Into the Spider-Verse
  [582, "horizon", "forest"],            // 63. The Lives of Others
  [37257, "iris", "silver"],             // 64. Witness for the Prosecution
  [599, "shutter", "silver"],            // 65. Sunset Boulevard
  [975, "ink", "silver"],                // 66. Paths of Glory
  [16869, "ink", "lichen"],              // 67. Inglourious Basterds
  [694, "fold", "rust"],                 // 68. The Shining
  [914, "shutter", "silver"],            // 69. The Great Dictator
  [12493, "ink", "silver"],              // 70. High and Low
  [679, "scan", "voltage"],              // 71. Aliens
  [299534, "orbit", "space"],            // 72. Avengers: Endgame
  [489, "fold", "rust"],                 // 73. Good Will Hunting
  [1163258, "curtain", "plum"],          // 74. 12th Fail
  [354912, "ribbon", "violet"],          // 75. Coco
  [862, "ribbon", "pink"],               // 76. Toy Story
  [49026, "scan", "steel"],              // 77. The Dark Knight Rises
  [279, "curtain", "gold"],              // 78. Amadeus
  [372058, "orbit", "sky"],              // 79. Your Name.
  [1333100, "ribbon", "pink"],           // 80. Attack on Titan: THE LAST ATTACK
  [20453, "curtain", "plum"],            // 81. 3 Idiots
  [197, "ink", "lichen"],                // 82. Braveheart
  [387, "shutter", "bronze"],            // 83. Das Boot
  [128, "ink", "forest"],                // 84. Princess Mononoke
  [670, "fold", "violet"],               // 85. Oldboy
  [935, "ink", "silver"],                // 86. Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb
  [14, "horizon", "forest"],             // 87. American Beauty
  [517814, "iris", "sepia"],             // 88. Capernaum
  [1368337, "orbit", "gold"],            // 89. The Odyssey
  [872, "ribbon", "rain"],               // 90. Singin' in the Rain
  [791523, "ink", "violet"],             // 91. Wildwood
  [311, "shutter", "wine"],              // 92. Once Upon a Time in America
  [475557, "scan", "steel"],             // 93. Joker
  [10193, "fold", "jade"],               // 94. Toy Story 3
  [1892, "scan", "voltage"],             // 95. Return of the Jedi
  [25237, "iris", "wine"],               // 96. Come and See
  [46738, "ink", "lichen"],              // 97. Incendies
  [641, "ink", "rain"],                  // 98. Requiem for a Dream
  [3782, "fold", "silver"],              // 99. Ikiru
  [103663, "iris", "sepia"],             // 100. The Hunt
  [38, "ink", "ice"],                    // 101. Eternal Sunshine of the Spotless Mind
  [284, "ink", "silver"],                // 102. The Apartment
  [947, "ink", "lichen"],                // 103. Lawrence of Arabia
  [949, "shutter", "wine"],              // 104. Heat
  [111, "scan", "steel"],                // 105. Scarface
  [14160, "fold", "jade"],               // 106. Up
  [500, "curtain", "carmine"],           // 107. Reservoir Dogs
  [62, "orbit", "silver"],               // 108. 2001: A Space Odyssey
  [996, "shutter", "silver"],            // 109. Double Indemnity
  [7508, "ribbon", "plum"],              // 110. Like Stars on Earth
  [213, "horizon", "forest"],            // 111. North by Northwest
  [600, "ink", "lichen"],                // 112. Full Metal Jacket
  [60243, "fold", "rust"],               // 113. A Separation
  [1317149, "ink", "rain"],              // 114. I Swear
  [562, "horizon", "bronze"],            // 115. Die Hard
  [89, "scan", "steel"],                 // 116. Indiana Jones and the Last Crusade
  [832, "shutter", "silver"],            // 117. M
  [595, "ink", "silver"],                // 118. To Kill a Mockingbird
  [194, "fold", "carmine"],              // 119. Amélie
  [426, "iris", "voltage"],              // 120. Vertigo
  [15, "shutter", "silver"],             // 121. Citizen Kane
  [9277, "fold", "rust"],                // 122. The Sting
  [37165, "iris", "sky"],                // 123. The Truman Show
  [106646, "shutter", "wine"],           // 124. The Wolf of Wall Street
  [185, "scan", "steel"],                // 125. A Clockwork Orange
  [530915, "horizon", "sepia"],          // 126. 1917
  [11324, "fold", "violet"],             // 127. Shutter Island
  [19, "scan", "silver"],                // 128. Metropolis
  [107, "scan", "steel"],                // 129. Snatch
  [613, "ink", "lichen"],                // 130. Downfall
  [2118, "scan", "lichen"],              // 131. L.A. Confidential
  [490132, "fold", "gold"],              // 132. Green Book
  [360814, "curtain", "plum"],           // 133. Dangal
  [5156, "ink", "silver"],               // 134. Bicycle Thieves
  [329, "ink", "forest"],                // 135. Jurassic Park
  [821, "iris", "silver"],               // 136. Judgment at Nuremberg
  [272, "scan", "steel"],                // 137. Batman Begins
  [872585, "iris", "rust"],              // 138. Oppenheimer
  [938, "horizon", "sand"],              // 139. For a Few Dollars More
  [7345, "iris", "sepia"],               // 140. There Will Be Blood
  [16672, "shutter", "silver"],          // 141. Woman in the Dunes
  [556574, "ink", "rain"],               // 142. Hamilton
  [239, "fold", "silver"],               // 143. Some Like It Hot
  [103, "scan", "rust"],                 // 144. Taxi Driver
  [600354, "fold", "rust"],              // 145. The Father
  [745, "scan", "lichen"],               // 146. The Sixth Sense
  [705, "fold", "silver"],               // 147. All About Eve
  [10098, "iris", "silver"],             // 148. The Kid
  [11645, "ink", "carmine"],             // 149. Ran
  [1091, "scan", "ice"],                 // 150. The Thing
  [146233, "curtain", "carmine"],        // 151. Prisoners
  [6977, "shutter", "bronze"],           // 152. No Country for Old Men
  [524, "scan", "steel"],                // 153. Casino
  [361743, "horizon", "bronze"],         // 154. Top Gun: Maverick
  [24, "shutter", "gold"],               // 155. Kill Bill: Vol. 1
  [1417, "ink", "forest"],               // 156. Pan's Labyrinth
  [33, "horizon", "sand"],               // 157. Unforgiven
  [453, "iris", "sepia"],                // 158. A Beautiful Mind
  [4935, "ribbon", "jade"],              // 159. Howl's Moving Castle
  [508965, "ribbon", "pink"],            // 160. Klaus
  [3090, "shutter", "silver"],           // 161. The Treasure of the Sierra Madre
  [12, "fold", "jade"],                  // 162. Finding Nemo
  [687163, "scan", "voltage"],           // 163. Project Hail Mary
  [1955, "iris", "silver"],              // 164. The Elephant Man
  [11878, "shutter", "silver"],          // 165. Yojimbo
  [5925, "ink", "lichen"],               // 166. The Great Escape
  [1311031, "ink", "violet"],            // 167. Demon Slayer: Kimetsu no Yaiba Infinity Castle
  [762, "ink", "forest"],                // 168. Monty Python and the Holy Grail
  [521, "scan", "steel"],                // 169. Dial M for Murder
  [25376, "scan", "lichen"],             // 170. The Secret in Their Eyes
  [770, "horizon", "sepia"],             // 171. Gone with the Wind
  [100, "shutter", "wine"],              // 172. Lock, Stock and Two Smoking Barrels
  [640, "scan", "steel"],                // 173. Catch Me If You Can
  [829, "iris", "rain"],                 // 174. Chinatown
  [752, "scan", "voltage"],              // 175. V for Vendetta
  [207, "iris", "sepia"],                // 176. Dead Poets Society
  [12445, "ink", "forest"],              // 177. Harry Potter and the Deathly Hallows: Part 2
  [150540, "fold", "jade"],              // 178. Inside Out
  [627, "curtain", "carmine"],           // 179. Trainspotting
  [359940, "shutter", "wine"],           // 180. Three Billboards Outside Ebbing, Missouri
  [11659, "ribbon", "wine"],             // 181. The Best of Youth
  [3175, "iris", "sepia"],               // 182. Barry Lyndon
  [826, "horizon", "sepia"],             // 183. The Bridge on the River Kwai
  [548, "iris", "silver"],               // 184. Rashomon
  [665, "scan", "steel"],                // 185. Ben-Hur
  [1184918, "orbit", "ice"],             // 186. The Wild Robot
  [324786, "ink", "lichen"],             // 187. Hacksaw Ridge
  [2062, "ribbon", "pink"],              // 188. Ratatouille
  [59440, "shutter", "voltage"],         // 189. Warrior
  [76341, "horizon", "rust"],            // 190. Mad Max: Fury Road
  [70, "horizon", "forest"],             // 191. Million Dollar Baby
  [21334, "iris", "sepia"],              // 192. Children of Heaven
  [275, "scan", "steel"],                // 193. Fargo
  [8392, "ink", "jade"],                 // 194. My Neighbor Totoro
  [13223, "horizon", "forest"],          // 195. Gran Torino
  [10191, "ribbon", "pink"],             // 196. How to Train Your Dragon
  [76203, "fold", "rust"],               // 197. 12 Years a Slave
  [11423, "fold", "rust"],               // 198. Memories of Murder
  [1578, "horizon", "forest"],           // 199. Raging Bull
  [120467, "fold", "pink"],              // 200. The Grand Budapest Hotel
] as const;
