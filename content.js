const greetingContent = {
  questions: [
    { type: 'photos' },
    { type: 'music' },
    {
      type: 'choice',
      category: 'Обращение года',
      title: 'Какое из этих слов чаще всего встречалось в моих сообщениях тебе?',
      answers: ['Софочка', 'Солнце', 'Бусинка', 'Булочка'],
      correctIndex: 1,
      reveal: '«Солнце» обошло «Софочку» со счётом 1 208 против 1 090.'
    }
  ],
  location: 'Ты можешь получить свой подарок в своей любимой кофейне Череповца. Нужно заказать «Секретный напиток».',
  photos: [1, 2, 3, 4, 5, 6],
  tracks: [
    {
      artist: 'The Neighbourhood', title: 'The Beach',
      cover: 'music/the-beach.jpg',
      preview: 'music/the-beach.m4a'
    },
    {
      artist: 'Atomic Blue', title: "You're Right", correct: true,
      cover: 'music/youre-right.jpg',
      preview: 'music/youre-right.m4a'
    },
    {
      artist: 'Lorde', title: 'Ribs',
      cover: 'music/ribs.jpg',
      preview: 'music/ribs.m4a'
    },
    {
      artist: 'J.Cole', title: 'Work Out',
      cover: 'music/work-out.jpg',
      preview: 'music/work-out.m4a'
    },
    {
      artist: 'Lana Del Rey', title: 'Brooklyn Baby',
      cover: 'music/brooklyn-baby.jpg',
      preview: 'music/brooklyn-baby.m4a'
    },
    {
      artist: 'Drake feat. Majid Jordan', title: 'Hold On, We’re Going Home',
      cover: 'music/hold-on-were-going-home.jpg',
      preview: 'music/hold-on-were-going-home.m4a'
    }
  ]
};
