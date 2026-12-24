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
    text: 'Lucky Thursday? I Heard That You Are on A Day Off Today…Well I Hope You\’ll Enjoy This Short Break Before Being Back on Duty Again, Doctor.',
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
    top:       { title: 'BRANCHED',           text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image : null },
    rightHigh: { title: 'Poem Branch!',          text: 'I\’m not sure my heart belongs to me anymore, not when it\’s this full of you. It reaches for you in corners of the world no one else has been, somewhere between what\’s real and what I can only imagine. Past all reason, it moves through quiet dreams and borrowed time, saying your name in a language only longing understands.', image: null },
    rightMid:  { title: 'Reminder!',          text: 'Dont Forget to send me the 10 photos okayy?! Im so invested i could drown myself in those pictures rn.', image: "img/photokev.jpeg" },
    upperLeft: { title: 'BRANCHED!',     text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    leftTall:  { title: 'Loom Bloom',      text: 'Keena told me that she\’ve been planting our favorite flowers lately, she even waters them since days ago! I already told her that i like the flowers blooming around her tree, what about you?', image: null },
    leftLow:   { title: 'BRANCHED',         text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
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
    front: { image: 'img/nabii.jpeg', alt: 'Keena the koala napping in a gum tree', caption: 'Floppy Flip Me!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'The Not-So-Innocent Woman!',
    body: [
      "You know i think fate put me in a surprisingly weird way, so when you told me about your third account last night, and i typed the username, the first thing that was on my head is im really shocked and i just cant put off a smile from my face. Even tho maybe you did it unintentionally to put that username ofc.",
      "So theres a reason why i really love to rewatch nevertheless, because i really like the concept and the way they explain the semiotics of a Butterfly. I even researched about the anatomy of it, and researches about that too. Funfact! They remember being caterpillars, and i think it is quite fascinating, and when you think of it, it is really related to the Drama.",
      "나비 (Na-bi) is the word for it in Korean, soo the way you separate the dot between your username is reminding me of that K-Drama HAHAHAHAHA.  well ofc i dont wanna manifest the wild actions of songkang in that drama like you tease me last night! but i really liked the ending of them being together and im rooting just for the ending…",
      "ps. if theres a scene that i could recreate with you from that drama, i\’d say it\’s the candy scene (you can search it up on tiktok in case you forgot about it)."
    ],
    
    links: [
      { label: '5-Minutes Read', url: 'https://monoculus.substack.com/p/i-can-handle-you?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAdGRleAWYHdZleHRuA2FlbQIxMQBwZG9mAmZkaWQWUUroUM1sWxDwUBhE1ZJbWMc0wTzISHNydGMGYXBwX2lkDzEyNDAyNDU3NDI4NzQxNAABp2rrlTHTwDbdd9WcJWNyFO0yIGXqugT48fxVkuJGtG5Ct-dwyj1f-6HqKC0E_aem_WUW7OlqLzFj1bqFK5VETGg&utm_id=97760_v0_s00_e0_tv3' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
