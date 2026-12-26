// All prices are totals for the selected length of stay, in UZS.
const kit = (description, list) => ({description, games:list.split('|')});
export const offers = {
  PS3: {rates:[120000,100000,80000], pad:10000, kits:[
    kit('O‘tgan avlodning eng sara o‘yinlarini qayta kashf etib, nostalgiya oqshomini o‘tkazing.',
      'Blur|UFC 3|Tekken 6|PES 18|PES 13|NFS Rivals|MK9 Complete Edition|Minecraft|Mafia 2|GTA 5|FIFA 19|Call of Duty Advanced Warfare|Assassin’s Creed|Army of Two'),
    kit('Futbol, poyga va yakkama-yakka janglarni sevuvchilar uchun.',
      'PES 21|PES 13|NFS Most Wanted|MK9 Complete Edition|Minecraft|GTA 5|Fight Night|FIFA Street|FIFA 19|Blur')
  ]},
  PS4: {rates:[160000,130000,120000], pickup:130000, kits:[
    kit('Oilaviy o‘yin kechasi va do‘stlar bilan klassik o‘yinlarni eslash uchun.',
      'Crash Bandicoot|Crash Nitro|Mafia 3|FIFA 25|GTA 5|MK11|RDR2|eFootball 2021|NFS Payback|Just Cause 3|Assassin’s Creed Odyssey|Spider-Man: Miles Morales|UFC 4|Unravel Two|COD Modern Warfare 2'),
    kit('Ochiq dunyolar, sport va PlayStation eksklyuzivlari. Yakka yoki sherigingiz bilan o‘ynang.',
      'Assassin’s Creed Valhalla|Crash Nitro|FIFA 24|GTA 5|Atomic Heart|Spider-Man: Miles Morales|Minecraft|The Last of Us 2|MK11|PES 21|NFS Heat|Star Wars Jedi: Fallen Order|UFC 4|Death Stranding|Ghost of Tsushima|Days Gone'),
    kit('Katta hikoyalar, shiddatli poygalar va sarguzashtlarni bir oqshomda sinab ko‘ring.',
      'Borderlands 3|Hitman|FIFA 25|GTA 5|Mafia 2|Mafia 1|Mafia 3|Metro Exodus|MK11|MK XL|NFS Heat|Star Wars Squadrons|UFC 4|NFS Payback|Rise of the Tomb Raider|Shadow of the Tomb Raider|The Witcher 3')
  ]},
  PS5: {rates:[220000,200000,180000], pad:30000, kits:[
    kit('Sehr-jodu, afsonaviy qahramonlar va yirik sarguzashtlar bir to‘plamda.',
      'GTA 6|Hogwarts Legacy|MK1|God of War|Spider-Man 2|FIFA 25|GTA 5|Tomb Raider (3 qism)|UFC 5|Mafia (2 qism)|Astro’s Playroom'),
    kit('Jamoa bo‘lib poygaga chiqing, jang qiling va sarguzashtlarni birga boshdan kechiring.',
      'GTA 6|It Takes Two|Call of Duty MW|FIFA 25|Crash Nitro|GTA 5|Battlefield V|NFS Heat|Crash Bandicoot|MK11|UFC 5|A Way Out|Starlit Kart Racing'),
    kit('Keng olamlar, kuchli hikoyalar va tezlikni sevuvchilar uchun.',
      'GTA 6|GTA 5|Cyberpunk 2077|FIFA 24|UFC 4|MK11|Hitman|NFS Heat|Project Cars|RDR2|UFC 5|Duck Race|FIFA 25'),
    kit('Sport, poyga va sarguzashtlar. Oila va katta davra uchun universal tanlov.',
      'GTA 6|FIFA 26|FIFA 25|eFootball 26|MK1|Metro Exodus|Mafia 3|Borderlands 3|Mafia Definitive Edition|The Witcher 3|UFC 4|NFS Payback|Shadow of the Tomb Raider|WRC 5|A Way Out|Tomb Raider Definitive'),
    kit('Crash klassikasidan Mafia trilogiyasigacha. Poyga, jang va sarguzashtlarni sinab ko‘ring.',
      'GTA 6|Crash Bandicoot|Crash Nitro|FIFA 25|eFootball 25|GTA 5|Mafia (1–2–3)|MK1|UFC 5|Metro Exodus|Silent Hill: The Short Message|Sniper Elite 4'),
    kit('Yakka yoki do‘stlar bilan o‘ynash uchun jang, poyga va hamkorlik o‘yinlari.',
      'GTA 6|MK11|Far Cry 6|GTA 5|FIFA 26|UFC 5|Tekken 7|Watch Dogs Legion|eFootball 26|UFC 4|The Witcher 3|Dying Light|A Way Out|Unravel Two|Starlit Adventures|Duck Race'),
    kit('Murakkab janglar, sport va shiddatli sarguzashtlar ishqibozlari uchun.',
      'GTA 6|GTA 5|Battlefield V|Far Cry 6|UFC 5|MK11|Doom|Watch Dogs Legion|The Witcher 3|Dying Light|A Way Out|Duck Race|FIFA 25|Unravel Two|Starlit Adventures')
  ]}
};
export const models = Object.keys(offers);
export const library = new Map();
for (const [model, offer] of Object.entries(offers)) {
  for (const name of new Set(offer.kits.flatMap(k=>k.games))) {
    if (!library.has(name)) library.set(name,[]);
    library.get(name).push(model);
  }
}
export const mismatch = 'Afsuski, sizning PlayStation modelingiz ushbu o‘yin uchun moslashtirilmagan.';
export const money = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' so‘m';
export function quote(order) {
  const {model,days,kit,pads,pickup,extras}=order || {};
  if (!models.includes(model)) throw Error('Avval PS3, PS4 yoki PS5 tanlang.');
  const o=offers[model];
  if (![1,2,3].includes(days) || !Number.isInteger(kit) || !o.kits[kit-1] ||
      !Number.isInteger(pads) || pads<0 || pads>(o.pad ? 3 : 0) ||
      typeof pickup!=='boolean' || (pickup && !(o.pickup && days===1)) ||
      !Array.isArray(extras) || extras.length!==new Set(extras).size)
    throw Error('Ijara parametrlarini tekshiring.');
  for (const game of extras) {
    if (!library.get(game)?.includes(model)) throw Error(mismatch);
    if (o.kits[kit-1].games.includes(game)) throw Error('Bu o‘yin to‘plamga kiritilgan.');
  }
  return (pickup ? o.pickup : o.rates[days-1]) + pads*(o.pad||0);
}
