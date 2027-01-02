/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'Do You Recognize from Which Photo of Yours is This Lego-Based Figure?',
    image: 'img/lego.png',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'Where are You Going for Saturday Night, N? I Hope You\’ll Have a Warm Night!',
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
    top:       { title: 'Thoughts?',           text: 'What do you think about the bouquet? I hope you do like it.', image : null },
    rightHigh: { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightMid:  { title: 'Sparks...',          text: 'Even if the world forgets how to bloom, I would still find my way to you, for you have always been my favourite reason to believe in tomorrow since the moment i trusted my heart.', image: null },
    upperLeft: { title: 'BRANCHED',     text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    leftTall:  { title: 'BRANCHED',      text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    leftLow:   { title: 'Is it True?',         text: 'That you\’ll feel uneasy & tantrums whenever im not calling sometimes? HAHAHAHAHA welp i need to confirm it tho…', image: null },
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
    front: { image: 'img/dusktilldawn.png', alt: 'Keena the koala napping in a gum tree', caption: 'Flip Me!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'As Long As The Lemon Trees Grow!',
    body: [
      "There is an interesting implicit lines in the book “as long as the lemon trees grow”, i saw a tiktok video of someone recurring one of a convo and reviewing it and i recall something that i wrote on my substack about it.",
      "Its when Salama & Kenan are urging for each other, the way they view each other\’s souls is explaining that perhaps the most beautiful form of love isn't finding someone with whom you can experience every extraordinary things in this world, but finding someone with whom even the most ordinary things become worth looking forward to.",
      "Like what i\’ve said yesterday, corresponds to it, it was about knowing that whatever life brings, there's someone you'd still choose to sit beside, even when there's absolutely nothing to do and nothing much to say. And I'd choose that kind of love with you, over and over again.",
    ],
    
    links: [
      // secret: 'bouquet' makes this link open the secret (black curtain -> "Click Me" -> glowing bouquet)
      { label: 'Here\'s For You', secret: 'bouquet' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },

  // The Polaroid glued to the tree trunk (seen from the other side of the tree). Click it to see it up close.
  //   image  : path to your photo (relative to index.html), e.g. 'img/us.jpg'; null = a placeholder. It is cropped to a square from the middle.
  //   caption: the handwritten line on the white border
  polaroid: {
    image: "img/childhood.png",
    caption: 'Vettlehelm',
    alt: 'Vettlehelm',
  },

  // New Year's fireworks in the night sky, by Jakarta time (WIB).
  //   from / to: hours (0-23). 23 and 2 means 23:00 until 02:00 (it wraps past midnight).
  //   enabled: false turns them off. Preview them any time by adding ?time=newyear to the address.
  //   (The fireworks code is commented out in script.js for now, see NEW YEAR FIREWORKS; these settings wait for it.)
  newYearFireworks: {
    enabled: true,
    from: 23,
    to: 2,
  },

  // The secret behind "No Link(s) For Today" in the mailbox.
  //   button: the glowing text that appears once the screen has gone black.
  //   letter: the golden letter set into the front of the bouquet's paper wrap (1 or 2 characters).
  secretBouquet: {
    button: 'Click Me',
    letter: 'N',
  },
};
