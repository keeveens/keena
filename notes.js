/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'K said that he missed your cute smile, Could you perhaps send him a photo? He would really be very happy!',
    image: 'img/sadface.jpeg',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'There you are! I saved a sunny spot on this branch just for you, N. How are you doing? I hope your Wednesday will go well!',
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
    top:       { title: 'I have to Lead the Kiss?',           text: 'well ofc!! i\’ve never wanting to become a leader so bad in my life HAHAHAHAHA. i\’ll be a greater leader than abraham lincoln i think…', image : null },
    rightHigh: { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightMid:  { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    upperLeft: { title: 'Call Me!',     text: 'i hope today theres no more suspicious & weird guy forcing you to have a convo and also following you everywhere making u feel uncomfortable. you call me immediately if you ever face that condition again! put it on speaker and i\’ll make him to play his phone in a split second.', image: null },
    leftTall:  { title: 'BRANCHED',      text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    leftLow:   { title: 'SCENT TIME!',         text: 'your specific scent! i only can choose one picture back then, heres the full one! i think you will give like a strong musk-ambery scent and a little hint of floral-ish vanilla similar like the le labo lys41. and also your base notes & skincent will be very ambery with pathchouli on top of it!', image: 'img/Amber.png' },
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
        image: 'img/interesting.jpeg', imageAlt: '',
        title: 'An Unexpected Door is Unlocking in Your Path',
        text: [
          'The crow has brought a key to a doorway you didn\'t know existed, and the tree is opening its secret entrance. Something unusual, curious, or surprisingly meaningful is about to cross your threshold.',
          
        ],
      },
      {
        image: 'img/normalday.jpeg', imageAlt: '',
        title: 'It Is Okay to Go Through A Normal Day',
        text: ['Take a deep, grateful breath. The cottage is warm, the kettle is humming, and the world is demanding nothing of you.', 'Enjoy your favorite comfort, savor the quiet hours, and rest easy knowing that a normal, gentle day is a rare and precious sanctuary.'],
      },
      {
        image: 'img/tiring.jpeg', imageAlt: '',
        title: 'The Roots Hold You When Your Strength is Spent',
        text: ['Today isnt about achieving, fixing, or solving, You are more of a surrendering kind to gravity for today, so let go of expectations and allow yourself to stop for a little bit of time!.'],
      },
      {
        image: 'img/muchofluck.jpeg', imageAlt: '',
        title: 'Ah...I Knew You\'re Gonna Be Lucky!',
        text: ['The winds of fortune are catching you mid-stride.', 'Keep your hands open! stay receptive, and trust that the universe is giving you ummm some kind of a cosmical wink! Say yes to chances you\’d normally pass up cuz today\'s luck is looking for you'],
      },
      {
        image: 'img/verygood.jpeg', imageAlt: '',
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
    front: { image: 'img/runaway.jpg', alt: 'Keena the koala napping in a gum tree', caption: 'Hi Cutie, Flip Me!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'Hello Beautiful',
    body: [
      "Thinking of you keeps me awake, dreaming of you keeps my asleep, being with you keeps me alive. ",
      "I\’ve written a substack article from months ago, maybe if you have some spare time you can read it a bit. the inspiration of that writing is from two of my favorite novel (The Alchemist & The Little Prince) and it gave me the idea to write about it. ",
      "i just want you to know that i can handle you. Oh there are 3 branches for today, make sure you read all of em!"
    ],
    
    links: [
      { label: '5-Minutes Read', url: 'https://monoculus.substack.com/p/i-can-handle-you?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAdGRleAWYHdZleHRuA2FlbQIxMQBwZG9mAmZkaWQWUUroUM1sWxDwUBhE1ZJbWMc0wTzISHNydGMGYXBwX2lkDzEyNDAyNDU3NDI4NzQxNAABp2rrlTHTwDbdd9WcJWNyFO0yIGXqugT48fxVkuJGtG5Ct-dwyj1f-6HqKC0E_aem_WUW7OlqLzFj1bqFK5VETGg&utm_id=97760_v0_s00_e0_tv3' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
