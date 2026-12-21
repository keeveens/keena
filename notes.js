/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'Kevin is currently thinking about this picture',
    image: 'img/test.jpeg',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'Hi, I Hope Your Day is Going Pretty Well Today! Accompany Me for a Little Bit While You Can Check On a Few Things Here, N! ',
    seconds: 15,
  },
  bubbleColor: '#e6d3a8',   // fill colour of the speech bubble (text stays dark, so keep it light)
  autoWave: true,

  // Background song. Drop your file into the /audio folder and point `src` at it.
  // Browsers only allow sound after the visitor's first click/tap, so it starts then.
  music: {
    src: 'audio/song.mp3',   // '' (empty) = no music
    title: 'Japanese Denim -  Daniel Caesar',               // optional, shown as a tooltip on the speaker button
    volume: 0.5,            // 0 – 1
    loop: true,
    showButton: true,        // false = hide the little mute button
  },

  // Messages for the tree's branches. Clicking a branch (or any of its leaves) zooms the camera in
  // and shows the message on a leaf-shaped card; closing zooms back out. `image` is optional (null = none).
  // Use {name} for the koala's name. Leave a branch out to show a friendly default.
  branches: {
    top:       { title: 'BRANCHED',           text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightHigh: { title: 'BRANCHED!',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightMid:  { title: 'BRANCHED!',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: "img/img.jpeg" },
    upperLeft: { title: '195 Kisses Eh?',     text: 'Im still thinking about how your voice were tremendously happy & shaking at the same time last night HAHAHAHAHA. welp this is literally my expressions when we talked last nightt.', image: 'img/Pedro.jpg' },
    leftTall:  { title: 'Hopes :D',      text: 'I hopee you\’re having a good day todaayy! dont forget tell me anything about your day okaayy. i miss youuu so muchhh!', image: null },
    leftLow:   { title: 'Kevin\'s Poem Branch...',         text: 'From the Book “This Made Me Think of Us” \nYou are my miracle.\n unexpected.\n undodgeable.\n undeniable.\n there will never be a day when i dont fall in love with you all over again.', image: null },
    lowBranch: { title: 'The napping branch', text: 'This sturdy branch holds Keena for up to twenty hours of sleep a day. It has never once complained.', image: null },
  },

  // The postcard leaning against the tree (click it to open the popup).
  postcard: {
    // When this message was posted. Visitors who haven't read it yet see the koala
    // announce it on arrival; change this date/time to announce a NEW message again.
    // A date in the future keeps the message hidden until then. (null = always available)
    postedAt: '2026-12-20T09:00:00',

    // The bubble the koala shows on first visit while the message is unread (click it to open the postcard).
    notify: {
      text: 'Hey there, you got a message!',
      cta: 'Open postcard',
    },

    // Front of the card: the picture, and the caption used on both the popup and the 3D card.
    front: { image: 'img/K1.jpeg', alt: 'Nabila the koala napping in a gum tree', caption: 'Hi Cutie, Flip Me!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'A Letter For You!,',
    body: [
      "First things first, the koala\’s name is Keena! (she\’s a girl btw). I\’ve think hard enough to finally decide that, i even reads my e-books to find a good name that fits but it all leads to that name at the end of the day. I think it suits her so much you even can tell just by looking at her cute innocent face!! Oh and dont worry, she’s always will welcome you and smile towards you sayaang.",
      "I made this so you can open this website everyday to check on this mailbox and also you can click the branches of the tree, OH and you can click on the Koala too to see something beautiful will pop-up! it took me so many tries to make it work arghhh but thankfully it worked im so happy). You wont be bored because everyday i will replace all of the photo\’s, the words, and the affirmations, and i might add an extra cute stuff too! (this is my limitation but i will ask for my brother\’s help if needed in the future hehehehe).",
      "So let me explain a little bit, you have to open the mailbox daily, i might attach a link to something alsoo, but there will be words of just how grateful i am to have you everyday in the mailbox. Also the tree branches! they\’re full of surprises! you might be lucky on some branches hehehehe. And lastly, when you tap on Keena, she will immediately show what she is thinking right now! (im really connected to her so i obviously think the same thing as her HAHAHAHAH).",
      "Maybe that was it, i hope you like it sayaang! dont forget to open it dailyyy okaayy? i loveee u so muchh!"
    ],
    
    links: [
      { label: 'No Link(s) For Today', url: 'https://example.com' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
