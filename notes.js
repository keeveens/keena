/* ============================================================
   EVERYTHING YOU CAN EDIT LIVES HERE. Visitors can't change it.
   Image / audio paths are relative to index.html.
   ============================================================ */
window.KOALA_NOTES = {
  name: 'Keena',

  // Shown (the same one every time) when the koala is clicked. `image` is optional: use null for text only.
  message: {
    text: 'K said he\’s having a Contemplatio state yesterday whenever he looked at every single of your photo, oh and also he said he is truly sorry for being asleep since he knew that you missed his charismatic voice last night! Keena thinks K is very weird…',
    image: 'img/nabii.jpeg',
    imageAlt: 'Geeze',
  },
  // Bubble the koala shows when someone arrives. It disappears `seconds` after they first entered.
  // Use text: '' to turn it off.
  greeting: {
    text: 'Grrrr…Its Saturday Already?! Keena is feeling sooo so sleepy today…',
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
    top:       { title: 'Been Thinking About...',           text: 'I just saw a sentence from substack that i truly relate to. I believe the most intimate thing in the entire world is wanting someone when you\’re tired. Like i just had the longest day of my life and i dont want anyone beside me or talk to me except you, i just want you.', image : null },
    rightHigh: { title: 'BRANCHED',          text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
    rightMid:  { title: 'You Have\'nt Answer Keena\'s Question!',          text: 'About the flowers.. She wants to plant more of your favorite flowers, could you tell me what are those flowers of your preferences? She\’d be happy to plant it!', image: null },
    upperLeft: { title: 'Petrichor\'s',     text: 'Last night was cute! Your aunt was so funny HAHAHAHA. You do not have to carry any worry here aunty, I intend to love your niece with everything I have, and to grow into the kind of man who always makes her feel safe in it!', image: null },
    leftTall:  { title: 'BRANCHED',      text: 'This branch is not filled with anything yet! Keena\’s always sleeping here for today, try another one!', image: null },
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
    front: { image: 'img/sunset.png', alt: 'Keena the koala napping in a gum tree', caption: 'Orange Skies!' },
    readHint: 'click to read →',   // small line on the 3D card

    // Back of the card.
    title: 'Sunsets Skies Are Just Something',
    body: [
      "There is a specific kind of stillness that arrives with an orange sunset, the kind that makes you instinctively slow down without knowing why.  Even as the light thins and the shadows stretch across the ground..",
      "There is just something oddly comforting about watching the day leave like that, its like the day is completely sure of its own ending.",
      "When you send that sunset photo, i immediately search a photo out of my gallery when im in Lombok looking at the similar one. Whenever i looked at those beautiful sunsets, i always picture myself seeing it next to you, while we can do a lot of things (talking our hearts out, opening gifts….just that).",
    ],
    
    links: [
      { label: 'No Link(s) For Today', url: 'null' },
     
    ],
    signoff: 'With Love,',
    from: 'Keena the Koala',
  },
};
