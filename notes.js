/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Koko',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'Hi, I’m Koko! 🐨 The doctor is in — say ahh!',
    image: 'img/img.jpeg',
    imageAlt: 'Koko the koala napping in a gum tree',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'Hi! How are you today?',
    seconds: 15,
  },
  bubbleColor: '#e6d3a8',   // fill colour of the speech bubble (text stays dark, so keep it light)
  autoWave: true,

  // Background song. Drop your file into the /audio folder and point `src` at it.
  // Browsers only allow sound after the visitor's first click/tap, so it starts then.
  music: {
    src: 'audio/song.mp3',   // '' (empty) = no music
    title: 'Japanese Denim -  Daniel Caesar',               // optional, shown as a tooltip on the speaker button
    volume: 0.35,            // 0 – 1
    loop: true,
    showButton: true,        // false = hide the little mute button
  },

  // Messages for the tree's branches. Clicking a branch (or any of its leaves) zooms the camera in
  // and shows the message on a leaf-shaped card; closing zooms back out. `image` is optional (null = none).
  // Use {name} for the koala's name. Leave a branch out to show a friendly default.
  branches: {
    top:       { title: 'The treetop',        text: 'The best view in the forest, and the freshest leaves. Koalas rarely climb this high \u2014 it\u2019s too much effort before a nap.', image: null },
    rightHigh: { title: 'Eucalyptus buffet',  text: 'Koalas can be picky: they only munch a handful of the hundreds of eucalyptus species. {name} is a fussy eater, too.', image: null },
    rightMid:  { title: 'Sunbathing spot',    text: 'On sunny mornings {name} stretches out here and warms up. Leaf-hugging is serious business.', image: "img/img.jpeg" },
    upperLeft: { title: 'Secret hideout',     text: 'Hidden behind the leaves, this is where {name} naps when the visitors get too loud. Shhh!', image: null },
    leftTall:  { title: 'Leafy lookout',      text: 'From up here you can see the whole garden. Ten out of ten, would loaf again.', image: null },
    leftLow:   { title: 'Snack twig',         text: 'The emergency snack twig. Don\u2019t tell anyone, but there\u2019s usually a spare leaf tucked in here.', image: null },
    lowBranch: { title: 'The napping branch', text: 'This sturdy branch holds {name} for up to twenty hours of sleep a day. It has never once complained.', image: null },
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
    front: { image: 'img/img.jpeg', alt: 'Koko the koala napping in a gum tree', caption: '123!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'Dear traveller,',
    body: [
      "Test",
    ],
    links: [
      { label: 'My website', url: 'https://example.com' },
     
    ],
    signoff: 'With eucalyptus love,',
    from: 'Koko the Koala',
  },
};
