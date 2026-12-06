/**
 * Exact, complete text of all 13 Articles of Faith of
 * The Church of Jesus Christ of Latter-day Saints,
 * with pre-defined phrase chunks, key target words, and distractors.
 */
window.AOF_DATA = [
  {
    id: 1,
    title: "The Godhead",
    text: "We believe in God, the Eternal Father, and in His Son, Jesus Christ, and in the Holy Ghost.",
    chunks: [
      "We believe in God,",
      "the Eternal Father,",
      "and in His Son,",
      "Jesus Christ,",
      "and in the Holy Ghost."
    ],
    distractorChunks: [
      "and in all prophets,",
      "the Creator of earth,"
    ],
    keyWords: ["believe", "God", "Eternal", "Father", "Son", "Jesus", "Christ", "Holy", "Ghost"],
    distractorWords: ["Spirit", "Creator", "Heaven"]
  },
  {
    id: 2,
    title: "Individual Accountability",
    text: "We believe that men will be punished for their own sins, and not for Adam's transgression.",
    chunks: [
      "We believe that men",
      "will be punished",
      "for their own sins,",
      "and not for",
      "Adam's transgression."
    ],
    distractorChunks: [
      "for their parents' choices,",
      "will be forgiven"
    ],
    keyWords: ["believe", "men", "punished", "own", "sins", "not", "Adam's", "transgression"],
    distractorWords: ["mistakes", "rewarded", "Noah's"]
  },
  {
    id: 3,
    title: "The Atonement & Obedience",
    text: "We believe that through the Atonement of Christ, all mankind may be saved, by obedience to the laws and ordinances of the Gospel.",
    chunks: [
      "We believe that",
      "through the Atonement of Christ,",
      "all mankind may be saved,",
      "by obedience to the laws",
      "and ordinances of the Gospel."
    ],
    distractorChunks: [
      "without any effort,",
      "and traditions of men."
    ],
    keyWords: ["through", "Atonement", "Christ", "mankind", "saved", "obedience", "laws", "ordinances", "Gospel"],
    distractorWords: ["grace", "blessings", "covenants"]
  },
  {
    id: 4,
    title: "First Principles & Ordinances",
    text: "We believe that the first principles and ordinances of the Gospel are: first, Faith in the Lord Jesus Christ; second, Repentance; third, Baptism by immersion for the remission of sins; fourth, Laying on of hands for the gift of the Holy Ghost.",
    chunks: [
      "We believe that the first",
      "principles and ordinances of the Gospel are:",
      "first, Faith in the Lord Jesus Christ;",
      "second, Repentance;",
      "third, Baptism by immersion",
      "for the remission of sins;",
      "fourth, Laying on of hands",
      "for the gift of the Holy Ghost."
    ],
    distractorChunks: [
      "fifth, Fasting and prayer;",
      "for the blessing of health."
    ],
    keyWords: ["principles", "ordinances", "Faith", "Lord", "Repentance", "Baptism", "immersion", "remission", "Laying", "hands", "gift", "Holy", "Ghost"],
    distractorWords: ["Hope", "Charity", "sprinkling"]
  },
  {
    id: 5,
    title: "Priesthood Authority",
    text: "We believe that a man must be called of God, by prophecy, and by the laying on of hands by those who are in authority, to preach the Gospel and administer in the ordinances thereof.",
    chunks: [
      "We believe that a man",
      "must be called of God,",
      "by prophecy,",
      "and by the laying on of hands",
      "by those who are in authority,",
      "to preach the Gospel",
      "and administer in the ordinances thereof."
    ],
    distractorChunks: [
      "by popular vote,",
      "and write new books."
    ],
    keyWords: ["called", "God", "prophecy", "laying", "hands", "authority", "preach", "Gospel", "administer", "ordinances"],
    distractorWords: ["chosen", "wisdom", "teach"]
  },
  {
    id: 6,
    title: "Church Organization",
    text: "We believe in the same organization that existed in the Primitive Church, namely, apostles, prophets, pastors, teachers, evangelists, and so forth.",
    chunks: [
      "We believe in the same organization",
      "that existed in the Primitive Church,",
      "namely, apostles, prophets,",
      "pastors, teachers,",
      "evangelists, and so forth."
    ],
    distractorChunks: [
      "that began in modern times,",
      "kings, queens, and governors."
    ],
    keyWords: ["organization", "existed", "Primitive", "Church", "apostles", "prophets", "pastors", "teachers", "evangelists"],
    distractorWords: ["ancient", "deacons", "bishops"]
  },
  {
    id: 7,
    title: "Spiritual Gifts",
    text: "We believe in the gift of tongues, prophecy, revelation, visions, healing, interpretation of tongues, and so forth.",
    chunks: [
      "We believe in the gift of tongues,",
      "prophecy, revelation,",
      "visions, healing,",
      "interpretation of tongues,",
      "and so forth."
    ],
    distractorChunks: [
      "singing, dancing,",
      "dreaming of riches,"
    ],
    keyWords: ["gift", "tongues", "prophecy", "revelation", "visions", "healing", "interpretation"],
    distractorWords: ["miracles", "wisdom", "knowledge"]
  },
  {
    id: 8,
    title: "The Word of God",
    text: "We believe the Bible to be the word of God as far as it is translated correctly; we also believe the Book of Mormon to be the word of God.",
    chunks: [
      "We believe the Bible",
      "to be the word of God",
      "as far as it is translated correctly;",
      "we also believe the Book of Mormon",
      "to be the word of God."
    ],
    distractorChunks: [
      "as far as it is printed nicely;",
      "we also read many stories"
    ],
    keyWords: ["Bible", "word", "God", "translated", "correctly", "Book", "Mormon"],
    distractorWords: ["written", "copied", "scripture"]
  },
  {
    id: 9,
    title: "Continuing Revelation",
    text: "We believe all that God has revealed, all that He does now reveal, and we believe that He will yet reveal many great and important things pertaining to the Kingdom of God.",
    chunks: [
      "We believe all that God has revealed,",
      "all that He does now reveal,",
      "and we believe that He will yet reveal",
      "many great and important things",
      "pertaining to the Kingdom of God."
    ],
    distractorChunks: [
      "and that revelation has ended,",
      "pertaining to the kingdoms of earth."
    ],
    keyWords: ["God", "revealed", "now", "reveal", "yet", "great", "important", "pertaining", "Kingdom"],
    distractorWords: ["spoken", "promised", "forever"]
  },
  {
    id: 10,
    title: "Gathering & Restoration",
    text: "We believe in the literal gathering of Israel and in the restoration of the Ten Tribes; that Zion (the New Jerusalem) will be built upon the American continent; that Christ will reign personally upon the earth; and, that the earth will be renewed and receive its paradisiacal glory.",
    chunks: [
      "We believe in the literal gathering of Israel",
      "and in the restoration of the Ten Tribes;",
      "that Zion (the New Jerusalem)",
      "will be built upon the American continent;",
      "that Christ will reign personally upon the earth;",
      "and, that the earth will be renewed",
      "and receive its paradisiacal glory."
    ],
    distractorChunks: [
      "and in the scattering of nations;",
      "and stay the same forever."
    ],
    keyWords: ["literal", "gathering", "Israel", "restoration", "Ten", "Tribes", "Zion", "Jerusalem", "American", "continent", "Christ", "reign", "personally", "renewed", "paradisiacal", "glory"],
    distractorWords: ["Twelve", "peaceful", "kingdom"]
  },
  {
    id: 11,
    title: "Freedom of Worship",
    text: "We claim the privilege of worshiping Almighty God according to the dictates of our own conscience, and allow all men the same privilege, let them worship how, where, or what they may.",
    chunks: [
      "We claim the privilege",
      "of worshiping Almighty God",
      "according to the dictates of our own conscience,",
      "and allow all men the same privilege,",
      "let them worship how, where, or what they may."
    ],
    distractorChunks: [
      "according to the rules of neighbors,",
      "when, why, or whom they choose."
    ],
    keyWords: ["claim", "privilege", "worshiping", "Almighty", "God", "dictates", "conscience", "allow", "worship"],
    distractorWords: ["freedom", "command", "hearts"]
  },
  {
    id: 12,
    title: "Honoring the Law",
    text: "We believe in being subject to kings, presidents, rulers, and magistrates, in obeying, honoring, and sustaining the law.",
    chunks: [
      "We believe in being subject",
      "to kings, presidents, rulers, and magistrates,",
      "in obeying, honoring,",
      "and sustaining the law."
    ],
    distractorChunks: [
      "to captains, mayors, and judges,",
      "and questioning every rule."
    ],
    keyWords: ["subject", "kings", "presidents", "rulers", "magistrates", "obeying", "honoring", "sustaining", "law"],
    distractorWords: ["governors", "respecting", "peace"]
  },
  {
    id: 13,
    title: "Seeking Good Things",
    text: "We believe in being honest, true, chaste, benevolent, virtuous, and in doing good to all men; indeed, we may say that we follow the admonition of Paul—We believe all things, we hope all things, we have endured many things, and hope to be able to endure all things. If there is anything virtuous, lovely, or of good report or praiseworthy, we seek after these things.",
    chunks: [
      "We believe in being honest, true, chaste,",
      "benevolent, virtuous,",
      "and in doing good to all men;",
      "indeed, we may say that we follow",
      "the admonition of Paul—",
      "We believe all things, we hope all things,",
      "we have endured many things,",
      "and hope to be able to endure all things.",
      "If there is anything virtuous, lovely,",
      "or of good report or praiseworthy,",
      "we seek after these things."
    ],
    distractorChunks: [
      "the teachings of Moses—",
      "we run away from hard things."
    ],
    keyWords: ["honest", "true", "chaste", "benevolent", "virtuous", "admonition", "Paul", "believe", "hope", "endured", "endure", "lovely", "report", "praiseworthy", "seek"],
    distractorWords: ["kind", "patient", "faithful"]
  }
];

/**
 * Shared pool of unique content & distractor words across all 13 Articles
 * for dynamic distractor generation in Tier 1 and Word-Hunt Stream Fish.
 */
window.AOF_WORD_POOL = (() => {
  const seen = new Set();
  const pool = [];
  window.AOF_DATA.forEach((article) => {
    [...(article.keyWords || []), ...(article.distractorWords || [])].forEach((word) => {
      const clean = word.replace(/[^a-zA-Z']/g, "");
      const norm = clean.toLowerCase();
      if (clean && !seen.has(norm)) {
        seen.add(norm);
        pool.push(clean);
      }
    });
  });
  return pool;
})();
