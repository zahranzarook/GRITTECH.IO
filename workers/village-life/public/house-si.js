// What the house building says in Sinhala, beside the English. The key is the English text exactly as the game shows it;
// PAT is for lines with a number or a name in them. A line that is missing here simply appears in English only.
const D = {
  // the twelve steps
  'Cement, sand and bricks': 'සිමෙන්ති, වැලි සහ ගඩොල්', 'The foundation': 'අත්තිවාරම', 'Walls, the first half': 'බිත්ති, පළමු භාගය', 'Walls, up to the roof': 'බිත්ති, වහල දක්වා', 'Timber, tiles and doors': 'ලී, උළු සහ දොර ජනෙල්', 'The roof': 'වහල', 'Plastering the walls': 'බිත්ති කපරාරු කිරීම', 'Doors and windows': 'දොර ජනෙල්', 'The floor': 'පොළව', 'Painting': 'පාට කිරීම', 'The garden': 'මල් වත්ත', 'The housewarming': 'ගෙවැදීම',
  'Hire the lorry. Cement comes from the hardware shop in town, bricks from the kiln, sand and stones from the river.': 'ලොරිය කුලියට ගන්න. සිමෙන්ති ටවුමේ හාඩ්වෙයාර් එකෙන්, ගඩොල් පෝරණුවෙන්, වැලි සහ ගල් ගඟෙන්.',
  'Dig the trenches, mix the concrete and pour it.': 'අත්තිවාරම හාරලා, කොන්ක්‍රීට් අනලා දාන්න.',
  'Mix mortar and lay the red bricks, one set at a time.': 'බදාම අනලා, ගඩොල් පේළිය පේළිය බඳින්න.',
  'Climb the scaffold and finish the walls.': 'පලංචියට නැගලා බිත්ති ඉවර කරන්න.',
  'A lorry trip for the roof, the doors and the windows.': 'වහලටයි දොර ජනෙල්වලටයි බඩු ගේන්න ලොරියෙන් යන්න.',
  'Nail the timber and pass the tiles up, row by row.': 'ලී ඇණ ගහලා, උළු පේළිය පේළිය උඩට දෙන්න.',
  'Spread cement over the bricks with a trowel, until the wall is smooth.': 'මේසන් හැන්දෙන් ගඩොල් උඩ සිමෙන්ති ගාලා බිත්තිය මට්ටම් කරන්න.',
  'Choose your door and windows and fix them.': 'කැමති දොරයි ජනෙලුයි තෝරලා හයි කරන්න.',
  'Choose a colour and polish the cement floor with half a coconut.': 'පාටක් තෝරලා, පොල් කට්ටෙන් සිමෙන්ති පොළව ඔප දමන්න.',
  'Choose the colours of your home and roll on the paint.': 'ගෙදරට පාට තෝරලා, රෝලරෙන් පාට ගාන්න.',
  'Put plants and decorations in front. You choose which.': 'ගේ ඉස්සරහට මල් පැළයි සැරසිලියි දාන්න. තෝරන්නේ ඔයා.',
  'Give the house a name and invite the village.': 'ගෙදරට නමක් දාලා ගමේ අයට ආරාධනා කරන්න.',
  // where to go
  'Hire the lorry': 'ලොරිය කුලියට ගන්න', 'Drive the goods home': 'බඩු ගෙදරට අරන් යන්න', 'Go to my house': 'මගේ ගෙදරට යන්න',
  // the big buttons
  'Dig': 'හාරන්න', 'Pour': 'දාන්න', 'Level': 'මට්ටම', 'Stones': 'ගල්', 'Mortar': 'බදාම', 'Bricks': 'ගඩොල්', 'Hammer': 'ගහන්න', 'Throw': 'විසි කරන්න', 'Smooth': 'මට්ටම් කරන්න', 'Lift': 'උස්සන්න', 'Water': 'වතුර', 'Sweep': 'අතුගාන්න', 'Right': 'දකුණ', 'Left': 'වම', 'Welcome': 'පිළිගන්න', 'Unload': 'බාන්න', 'Hire': 'කුලියට', 'Drive': 'පදවන්න', 'Buy': 'ගන්න', 'House': 'ගෙදර', 'Pull': 'ගලවන්න', 'Swap': 'මාරු', 'Scoop': 'හිස් කරන්න', 'Fill': 'පුරවන්න', 'Paint': 'පාට ගාන්න', 'Sand': 'වැලි', 'Cement': 'සිමෙන්ති', 'Mix': 'අනන්න', 'More water': 'තව වතුර', 'More dry mix': 'තව වැලි, සිමෙන්ති', 'Use it anyway': 'කමක් නෑ, පාවිච්චි කරමු', 'Done': 'හරි',
  // what the work is
  'Red bricks': 'ගඩොල්', 'Roof timber': 'ලී', 'Roof tiles': 'උළු',
  'Mix the concrete': 'කොන්ක්‍රීට් අනන්න', 'Mix the mortar': 'බදාම අනන්න', 'Mix the plaster': 'කපරාරු බදාම අනන්න', 'Mix the floor cement': 'පොළවට සිමෙන්ති අනන්න', 'Now the water': 'දැන් වතුර දාන්න', 'Now mix it': 'දැන් හොඳට අනන්න',
  'Dig the trench for the foundation': 'අත්තිවාරමට කාණුව හාරන්න', 'Pour the concrete into the trenches': 'කාණුවලට කොන්ක්‍රීට් දාන්න', 'Concrete': 'කොන්ක්‍රීට්', 'Check that the foundation is flat': 'අත්තිවාරම මට්ටම්ද බලන්න', 'Spirit level': 'මට්ටම් ලෑල්ල', 'Set the stones and fill up the base': 'ගල් තියලා අත්තිවාරම පුරවන්න',
  'Spread the mortar': 'බදාම ගාන්න', 'Mortar first': 'මුලින්ම බදාම', 'Lay the bricks': 'ගඩොල් තියන්න', 'Is the wall straight?': 'බිත්තිය කෙළින්ද?', 'Nail the roof timber': 'වහලේ ලී ඇණ ගහන්න', 'Throw the tiles up to the Baas': 'උළු බාස්ට උඩට විසි කරන්න',
  'Spread the plaster over the bricks': 'ගඩොල් උඩ කපරාරුව ගාන්න', 'Plastering': 'කපරාරු කිරීම', 'Make the plaster smooth': 'කපරාරුව සිනිඳු කරන්න', 'Left side': 'වම් පැත්ත', 'Right side': 'දකුණු පැත්ත', 'Roll the paint over the front wall': 'ඉස්සරහ බිත්තියට පාට ගාන්න',
  'Put the front door in its place': 'ඉස්සරහ දොර හයි කරන්න', 'Put the left window in its place': 'වම් ජනේලය හයි කරන්න', 'Put the right window in its place': 'දකුණු ජනේලය හයි කරන්න', 'Front door': 'ඉස්සරහ දොර', 'Left window': 'වම් ජනේලය', 'Right window': 'දකුණු ජනේලය', 'Nail the frame': 'රාමුව ඇණ ගහන්න', 'Nail it straight': 'කෙළින් ඇණ ගහන්න', 'Lift it in': 'උස්සලා තියන්න',
  'Pour the coloured cement': 'පාට සිමෙන්ති දාන්න', 'Pour the floor': 'පොළවට සිමෙන්ති දාන්න', 'Polish with half a coconut: left, right': 'පොල් කට්ටෙන් ඔප දමන්න: වම, දකුණ', 'Polish': 'ඔප දැමීම', 'Choose what you like': 'කැමති එක තෝරන්න', 'Choose things for the garden': 'වත්තට දේවල් තෝරන්න', 'Plant everything': 'ඔක්කොම හිටවන්න', 'Water the plants': 'පැළවලට වතුර දාන්න', 'Water the garden': 'වත්තට වතුර දාන්න', 'Sweep the veranda': 'ඉස්තෝප්පුව අතුගාන්න', 'Give your house a name': 'ගෙදරට නමක් දාන්න', 'Open the door to the village': 'ගමේ අයට දොර අරින්න',
  // under the bar
  'Tap when it is in the green': 'කොළ පාටට ආවම ඔබන්න', 'Hit the nail in the green': 'කොළ පාටට ආවම ඇණයට ගහන්න', 'Hit in the green': 'කොළ පාටට ආවම ගහන්න', 'Throw in the green': 'කොළ පාටට ආවම විසි කරන්න', 'One long, even pull': 'එක දිගට, එක වගේ අදින්න', 'Water: stop in the green': 'වතුර: කොළ පාටේදී නවත්තන්න', 'More...': 'තව...', 'Stop now!': 'දැන් නවත්තන්න!', 'Too much!': 'වැඩියි!', 'Too dry': 'වතුර මදි', 'Too wet': 'වතුර වැඩියි', 'Rub the wall to spread the plaster': 'ඇඟිල්ලෙන් බිත්තිය අතුල්ලන්න', 'Rub the wall to paint it': 'ඇඟිල්ලෙන් බිත්තියට පාට ගාන්න',
  // short praise and warnings
  'Perfectly straight!': 'හරියටම කෙළින්!', 'Good enough': 'ඇති හොඳටම', 'A little crooked': 'ටිකක් ඇදයි', 'It will hold': 'වැඩේ කරගන්න පුළුවන්', 'Hmm...': 'බාස් ඔළුව වනනවා', 'Crash!': 'උළු බිඳුණා!', 'Covered!': 'සම්පූර්ණයි!', 'Beautiful!': 'ලස්සනයි!', 'The helpers did the other side': 'අනිත් පැත්ත ගෝලයෝ කළා', 'Shinier...': 'තව දිලිසෙනවා...', 'Like a mirror!': 'කණ්ණාඩියක් වගේ!', 'Good as new!': 'අලුත් වගේ!', 'A well kept home': 'හොඳට බලාගත්ත ගෙදරක්', 'Welcome home!': 'ගෙදරට සාදරයෙන් පිළිගන්නවා!', 'The lorry is yours for this trip': 'මේ ගමනට ලොරිය ඔයාගේ', 'Bring the lorry first': 'මුලින්ම ලොරිය ගේන්න', 'That is enough for the whole house': 'මුළු ගෙදරටම ඒ ඇති', 'Money back': 'සල්ලි ආපහු දුන්නා', 'Saved to your downloads': 'පින්තූරය සේව් කළා',
  // when nobody looked after it
  'Weeds have grown all over the land': 'ඉඩම පුරා වල් පැළ වැවිලා', 'The cement got wet and turned to stone': 'සිමෙන්ති තෙමිලා ගල් වෙලා', 'Rain water is standing in the trenches': 'කාණුවල වැහි වතුර පිරිලා', 'A crack runs up the front wall': 'ඉස්සරහ බිත්තිය පුපුරලා', 'A crack has opened above the window': 'ජනේලයට උඩින් බිත්තිය පුපුරලා', 'Tiles have slipped off the roof': 'වහලේ උළු ගැලවිලා', 'The paint is peeling': 'පාට ගැලවෙනවා', 'The flowers are dry': 'මල් වේලිලා', 'Cobwebs under the roof': 'වහල යට මකුළු දැල්',
  // the buttons of the board
  'Start building': 'වැඩ පටන් ගමු', 'Carry on': 'වැඩේ දිගටම', 'Start': 'පටන් ගන්න', 'Start anyway': 'කොහොමත් පටන් ගමු', 'Next step': 'ඊළඟ වැඩේ', 'Later': 'පස්සේ', 'Find a job': 'වැඩක් හොයමු', 'Repair': 'හදන්න', 'Look after it': 'ගෙදර බලාගන්න', 'OK': 'හරි', 'Back': 'ආපහු', 'Close': 'වහන්න', 'My house': 'මගේ ගෙදර', 'Drive on': 'ඉස්සරහට යමු', 'Drive home': 'ගෙදර යමු', 'Share': 'බෙදාගන්න', 'Save picture': 'පින්තූරය සේව් කරන්න', 'That is it': 'ඒක හරි', 'Share my house': 'ගේ යාළුවන්ට පෙන්නන්න', 'Plants and decorations': 'මල් සහ සැරසිලි',
};
const PAT = [
  [/^(Start|Next step|Repair|Paint), Rs (\d+)$/, (m, a, n) => `${D[a]}, රු. ${n}`], [/^Load what is needed, Rs (\d+)$/, (m, n) => `ඕන කරන ඔක්කොම පටවන්න, රු. ${n}`], [/^You need Rs (\d+) more$/, (m, n) => `තව රු. ${n}ක් ඕන. ගමේ කෙනෙක්ට උදව් කරන්න`],
  [/^Perfect (concrete|mortar|plaster|floor cement)!$/, () => 'හරියටම හරි!'], [/^Trench (\d) of 4$/, (m, n) => `කාණුව ${n}/4`], [/^Wall (\d) of 5$/, (m, n) => `බිත්තිය ${n}/5`], [/^Beam (\d) of 3$/, (m, n) => `ලී ${n}/3`], [/^Row (\d) of 7$/, (m, n) => `උළු පේළිය ${n}/7`], [/^Smooth (\d) of 3$/, (m, n) => `මට්ටම් කිරීම ${n}/3`],
  [/^Step (\d+) is done!$/, (m, n) => `පියවර ${n} ඉවරයි!`], [/^(?:(\d) stones, )?(\d) sand, 1 cement$/, (m, a, b) => `${a ? `ගල් ${a}, ` : ''}වැලි ${b}, සිමෙන්ති 1`], [/^Unload the (.+)$/, (m, g) => `${({ cement: 'සිමෙන්ති', sand: 'වැලි', stones: 'ගල්', 'red bricks': 'ගඩොල්', 'roof timber': 'ලී', 'roof tiles': 'උළු', 'doors and windows': 'දොර ජනෙල්', paint: 'තීන්ත' })[g] || 'බඩු'} බාන්න`],
];
export function si(t) { if (!t) return ''; if (D[t]) return D[t]; for (const [r, f] of PAT) { const m = r.exec(t); if (m) return f(...m); } return ''; }
