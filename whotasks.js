// Meningarna till "Vem är det?" (who_is, v39): barnet hör en mening om en person, ett djur eller en sak och trycker på rätt bild.
// Här lärs he/she, I och we/they, vad någon gör, och hur något är (full, tom, ren, smutsig). Ritas av who.js.
//   Bildens kod:  boy, girl, man, woman, me (barnets egen hjälte), we, they : läge
//                 läge = happy, sad, angry, tired, jump, run, dance, throw, catch, eller have=, like=, want= och en sak
//                 @sak:läge = ett djur eller en sak (jump, run, dance, sleep, full, empty, clean, dirty)
//   from   ordet som måste vara mött (banans första nya ord), stop = banan i värld 5 där meningen hör hemma
//   uses   ord som måste vara mötta. also = småord som får poäng om barnet har mött dem (he, she, we, they)
//   soft   we och they: ett fel kostar inget i yngre läget, det barnet ska höra dem men de krävs inte
//   intro  visas första gången: två meningar om samma bild, där bara ett ord byts ("The boy is happy." "He is happy.")
// Ljud: audio/s/<id>.mp3 (prototypes/audio/gen_pictasks.py), precis som i pictasks.js.
const slug = (en) => 'pw_' + en.toLowerCase().replace(/[.']/g, '').replace(/ /g, '_');
const FROM = { 3: 'boy', 4: 'candy', 6: 'throw', 7: 'man', 9: 'full', 10: 'clean', 11: 'phone' }, SMALL = ['he', 'she', 'we', 'they'];
const w = (stop, en, ok, no, uses, soft) => { const f = en.split(' ')[0].toLowerCase(); return { id: slug(en), en, stop, from: FROM[stop], ok, no, uses, also: SMALL.includes(f) ? [f] : [], who: ['i', ...SMALL].includes(f) ? f : '', soft: !!soft }; };
export const WHOTASKS = [
  w(3, 'The boy is happy.', 'boy:happy', ['girl:happy', 'boy:sad'], ['boy', 'happy']),
  w(3, 'The girl is sad.', 'girl:sad', ['boy:sad', 'girl:happy'], ['girl', 'sad']),
  w(3, 'The girl can run.', 'girl:run', ['boy:run', 'girl:jump'], ['girl', 'run']),
  w(3, 'I can jump.', 'me:jump', ['girl:jump', 'me:run'], ['jump']),
  w(3, 'I can run.', 'me:run', ['boy:run', 'me:jump'], ['run']),
  w(3, 'I have a cat.', 'me:have=cat', ['boy:have=cat', 'me:have=dog'], ['cat']),
  w(3, 'I have a ball.', 'me:have=ball', ['girl:have=ball', 'me:have=book'], ['ball']),
  w(3, 'I have a book.', 'me:have=book', ['boy:have=book', 'me:have=apple'], ['book']),
  w(4, 'I like candy.', 'me:like=candy', ['boy:like=candy', 'me:like=milk'], ['candy']),
  w(4, 'I like ice cream.', 'me:like=ice_cream', ['girl:like=ice_cream', 'me:like=pizza'], ['ice_cream']),
  w(4, 'I like my dog.', 'me:like=dog', ['boy:like=dog', 'me:like=cat'], ['dog']),
  w(4, 'I want a toy.', 'me:want=toy', ['girl:want=toy', 'me:want=cookie'], ['toy']),
  w(4, 'I want an apple.', 'me:want=apple', ['girl:want=apple', 'me:want=banana'], ['apple']),
  w(4, 'I want milk.', 'me:want=milk', ['boy:want=milk', 'me:want=juice'], ['milk']),
  w(6, 'The dog can jump.', '@dog:jump', ['@dog:sleep', '@cat:jump'], ['dog', 'jump']),
  w(6, 'The cat can sleep.', '@cat:sleep', ['@cat:run', '@dog:sleep'], ['cat', 'sleep']),
  w(6, 'The robot can dance.', '@robot:dance', ['@robot:sleep', '@dragon:dance'], ['robot', 'dance']),
  w(6, 'The dragon can run.', '@dragon:run', ['@dragon:sleep', '@horse:run'], ['dragon', 'run']),
  w(6, 'The pig can dance.', '@pig:dance', ['@pig:sleep', '@cow:dance'], ['pig', 'dance']),
  w(6, 'The boy can throw.', 'boy:throw', ['girl:throw', 'boy:catch'], ['boy', 'throw']),
  w(6, 'The girl can catch.', 'girl:catch', ['boy:catch', 'girl:throw'], ['girl', 'catch']),
  w(6, 'I can catch the ball.', 'me:catch', ['boy:catch', 'me:throw'], ['catch', 'ball']),
  w(7, 'He is happy.', 'boy:happy', ['girl:happy', 'boy:sad'], ['happy']),
  w(7, 'She is sad.', 'girl:sad', ['boy:sad', 'girl:happy'], ['sad']),
  w(7, 'He is angry.', 'man:angry', ['woman:angry', 'man:happy'], ['angry']),
  w(7, 'She is tired.', 'woman:tired', ['man:tired', 'woman:happy'], ['tired']),
  w(7, 'He can run.', 'man:run', ['woman:run', 'man:jump'], ['run']),
  w(7, 'She can jump.', 'girl:jump', ['boy:jump', 'girl:run'], ['jump']),
  w(7, 'She can dance.', 'woman:dance', ['man:dance', 'woman:run'], ['dance']),
  w(7, 'He is sad.', 'boy:sad', ['girl:sad', 'boy:happy'], ['sad']),
  w(7, 'The man is tired.', 'man:tired', ['woman:tired', 'man:angry'], ['man', 'tired']),
  w(7, 'The woman is happy.', 'woman:happy', ['man:happy', 'woman:sad'], ['woman', 'happy']),
  w(9, 'The cup is empty.', '@cup:empty', ['@cup:full', '@box:empty'], ['empty']),
  w(9, 'The cup is full.', '@cup:full', ['@cup:empty', '@box:full'], ['full']),
  w(9, 'The box is full.', '@box:full', ['@box:empty', '@plate:full'], ['box', 'full']),
  w(9, 'The box is empty.', '@box:empty', ['@box:full', '@cup:empty'], ['box', 'empty']),
  w(9, 'The plate is empty.', '@plate:empty', ['@plate:full', '@box:empty'], ['plate', 'empty']),
  w(9, 'The plate is full.', '@plate:full', ['@plate:empty', '@cup:full'], ['plate', 'full']),
  w(10, 'The dog is dirty.', '@dog:dirty', ['@dog:clean', '@cat:dirty'], ['dog', 'dirty']),
  w(10, 'The pig is clean.', '@pig:clean', ['@pig:dirty', '@dog:clean'], ['pig', 'clean']),
  w(10, 'The car is dirty.', '@car:dirty', ['@car:clean', '@bus:dirty'], ['car', 'dirty']),
  w(10, 'The hat is clean.', '@hat:clean', ['@hat:dirty', '@shoe:clean'], ['hat', 'clean']),
  w(10, 'The shoe is dirty.', '@shoe:dirty', ['@shoe:clean', '@hat:dirty'], ['shoe', 'dirty']),
  w(10, 'The robot is clean.', '@robot:clean', ['@robot:dirty', '@car:clean'], ['robot', 'clean']),
  w(11, 'We can jump.', 'we:jump', ['they:jump', 'we:run'], ['jump'], true),
  w(11, 'They can jump.', 'they:jump', ['we:jump', 'they:run'], ['jump'], true),
  w(11, 'We have a dog.', 'we:have=dog', ['they:have=dog', 'we:have=cat'], ['dog'], true),
  w(11, 'They have a cake.', 'they:have=cake', ['we:have=cake', 'they:have=pizza'], ['cake'], true),
  w(11, 'We like candy.', 'we:like=candy', ['they:like=candy', 'we:like=apple'], ['candy'], true),
  w(11, 'They like ice cream.', 'they:like=ice_cream', ['we:like=ice_cream', 'they:like=carrot'], ['ice_cream'], true),
  w(11, 'They can run.', 'they:run', ['we:run', 'they:jump'], ['run'], true),
  w(11, 'We can dance.', 'we:dance', ['they:dance', 'we:jump'], ['dance'], true),
];
const line = (en, look) => ({ id: slug('intro ' + en), en, look });
export const INTROS = {
  i: { cast: ['boy:jump', 'me:jump'], lines: [line('The boy can jump.', 'boy:jump'), line('I can jump.', 'me:jump')] },
  he: { cast: ['boy:happy', 'girl:happy'], lines: [line('The boy is happy.', 'boy:happy'), line('He is happy.', 'boy:happy')] },
  she: { cast: ['boy:happy', 'girl:happy'], lines: [line('The girl is happy.', 'girl:happy'), line('She is happy.', 'girl:happy')] },
  we: { cast: ['we:jump', 'they:jump'], lines: [line('We can jump.', 'we:jump'), line('They can jump.', 'they:jump')] },
};
INTROS.they = INTROS.we;
// "Se den hända": meningar ur meningsbygget som spelas upp som en liten scen när de är klara (id i content/world5.json).
export const SEE = { g_robot_dance: '@robot:dance', g_dog_jump: '@dog:jump', g_throw_ball: 'me:throw', g_dog_catch: '@dog:jump', g_girl_run: 'girl:run', g_man_happy: 'man:happy', g_he_happy: 'boy:happy', g_she_run: 'girl:run', g_he_tired: 'man:tired',
  g_cup_empty: '@cup:empty', g_box_full: '@box:full', g_plate_empty: '@plate:empty', g_dog_dirty: '@dog:dirty', g_hat_clean: '@hat:clean', g_they_jump: 'they:jump', g_we_candy: 'we:like=candy', g_they_phone: 'they:have=phone', g_we_dogs: 'we:have=dog',
  g_like_candy: 'me:like=candy', g_want_toy: 'me:want=toy', g_like_robot: 'me:like=robot', g_girl_happy: 'girl:happy', g_train_fast: '@train:run', g_have_ball: 'me:have=ball' };
