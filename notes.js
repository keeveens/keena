/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'K said he\’s hoping that today will not be as hot as last week, but he said as long as he can stare at your cute face, he\’s ready to fight the world. Oh he also mentioned some cheeseburgers after he said that…Keena loves burgers!',
    image: 'img/cantik.jpeg',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'Freaky Friday? Weird Dreams, Unexpected Plans… I Hope Yours Will be Not-So Freaky',
    seconds: 15,
  },
  bubbleColor: '#e6d3a8',   // fill colour of the speech bubble (text stays dark, so keep it light)
  autoWave: true,

  // Background song. Drop your file into the /audio folder and point `src` at it.
  // Browsers only allow sound after the visitor's first click/tap, so it starts then.
  music: {
    src: 'audio/song2.mp3',   // '' (empty) = no music
    title: 'Japanese Denim -  Daniel Caesar',               // optional, shown as a tooltip on the speaker button
    volume: 0.5,            // 0 – 1
    loop: true,
    showButton: true,        // false = hide the little mute button
  },

  // Messages for the tree's branches. Clicking a branch (or any of its leaves) zooms the camera in
  // and shows the message on a leaf-shaped card; closing zooms back out. `image` is optional (null = none).
  // Use {name} for the koala's name. Leave a branch out to show a friendly default.
  branches: {
    top:       { title: 'BRANCHED',           text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image : null },
    rightHigh: { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightMid:  { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    upperLeft: { title: 'Are You Even Real?',     text: 'I used to believe poetry was written in books, until your smile turned every ordinary moment into a beautiful verse of exceptional presence. I Love You!', image: null },
    leftTall:  { title: 'BRANCHED',      text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    leftLow:   { title: 'Seed Request!',         text: 'Keena asked me earlier about flowers.. She wants to plant more of your favorite flowers, could you tell me what are those flowers of your preferences? She\’d be happy to plant it!', image: null },
    lowBranch: { title: 'The napping branch', text: 'This sturdy branch holds Keena for up to twenty hours of sleep a day. It has never once complained.', image: null },
  },

  // The glass jar of envelopes under the low branch. Clicking it draws 5 envelopes; the visitor
  // picks one and its card opens full screen. Edit the 5 cards below:
  //   image : path to a picture (relative to index.html) or a URL; null = no picture
  //   title : optional heading ('' or leave it out for none)
  //   text  : 1–2 paragraphs, one string per paragraph
  // {name} works here too. Which envelope holds which card is shuffled on every draw.
  jar: {
    hint: 'Pick an envelope',
    sub: 'one of them is meant for you today',
    cards: [
      {
        image: 'img/interesting.jpg', imageAlt: '',
        title: 'An Unexpected Door is Unlocking in Your Path',
        text: [
          'The crow has brought a key to a doorway you didn\'t know existed, and the tree is opening its secret entrance. Something unusual, curious, or surprisingly meaningful is about to cross your threshold.',
          
        ],
      },
      {
        image: 'img/normalday.jpg', imageAlt: '',
        title: 'It Is Okay to Go Through A Normal Day',
        text: ['Take a deep, grateful breath. The cottage is warm, the kettle is humming, and the world is demanding nothing of you.', 'Enjoy your favorite comfort, savor the quiet hours, and rest easy knowing that a normal, gentle day is a rare and precious sanctuary.'],
      },
      {
        image: 'img/tiring.jpg', imageAlt: '',
        title: 'The Roots Hold You When Your Strength is Spent',
        text: ['Today isnt about achieving, fixing, or solving, You are more of a surrendering kind to gravity for today, so let go of expectations and allow yourself to stop for a little bit of time!.'],
      },
      {
        image: 'img/muchofluck.jpg', imageAlt: '',
        title: 'Ah...I Knew You\'re Gonna Be Lucky!',
        text: ['The winds of fortune are catching you mid-stride.', 'Keep your hands open! stay receptive, and trust that the universe is giving you ummm some kind of a cosmical wink! Say yes to chances you\’d normally pass up cuz today\'s luck is looking for you'],
      },
      {
        image: 'img/verygood.jpg', imageAlt: '',
        title: 'The Sun is Shining Directly Upon You So What Are You Waiting For? Bask in It!',
        text: ['This is a card of pure & radiant breakthrough! The sun is in full, smiling bloom, and everything in your world is singing.'],
      },
    ],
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
    front: { image: 'img/sketch.jpeg', alt: 'Keena the koala napping in a gum tree', caption: 'I Sketched Your Cuteness!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'Sketched They Way Out Of My Heart Too!',
    body: [
      "Dostoevsky wrote that beauty will save the world, though he never meant the cold, symmetrical beauty of marble statues. He meant this the living beauty of a soul that refuses to be narrowed by fear or indifference. It is a heavy admiration, yesss indeed, because it demands everything of me. It asks me to be better, braver, and more truthful of the things in me.",
      "And yet, I would not trade that weight for all the easy comfort in the world.",
      "Sorry if the drawing is not good enough..Also I have a question for you, what would you do if everyone in this world saw you the way that I see you right now?",
    ],
    
    links: [
      { label: 'No Link(s) For Today', url: 'null' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
