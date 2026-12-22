/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'Keena wonders why is this person\'s beauty is unmatchable & so unreal!',
    image: 'img/K2.jpeg',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'I Hope Your Tuesday Will Bloom Like Fresh Lilies!',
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
    rightHigh: { title: 'You\'re asking of K\'s sleep schedule?',          text: 'He visited me earlier and he said that he slept at 1 AM Last night...doing something related to the mailbox', image: null },
    rightMid:  { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: "img/img.jpeg" },
    upperLeft: { title: 'BRANCHED',     text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: 'image: null' },
    leftTall:  { title: 'The Eyes...',      text: 'Your eyes have a quiet, disarming gravity to them, hmmm, the kind that makes you lose your train of thought mid-sentence and forget what you were going to say next', image: "img/eyes.png" },
    leftLow:   { title: 'BRANCHED',         text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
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
    front: { image: 'img/bubblegum.png', alt: 'Nabila the koala napping in a gum tree', caption: 'Hi Cutie, Flip Me!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'I Miss You!',
    body: [
      "I think the moree i know you the more i see you as Princess Bubblegum HAHAHAHAHA, i dont know why but the way that sometimes you just goof around and being silly with me, but sometimes you also can be a very caring person & a serious one (welp ik it is hard for us to be serious when we talk) but you get what i meant! ",
      "But you know in one of the episodes she actually give a lot of kisses to Finn, and she even suffered from a love disease and i think that is super cuteee i can just picture you being her HAHAHAHA.",
          
    ],
    
    links: [
      { label: 'K Left Something Here For You', url: 'https://open.spotify.com/playlist/3X3Pc57LZLAvttfv26h2qA?si=11ff2293c88344e1' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
