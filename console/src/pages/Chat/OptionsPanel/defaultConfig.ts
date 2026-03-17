const defaultConfig = {
  theme: {
    colorPrimary: "#615CED",
    darkMode: false,
    prefix: "copaw",
    leftHeader: {
      logo: "",
      title: "Work with Clerk V.5",
    },
  },
  sender: {
    attachments: false,
    maxLength: 10000,
    disclaimer: "Your AI employee for getting work done",
  },
  welcome: {
    greeting: "Hello, how can I help you today?",
    description:
      "I am a helpful assistant that can help you with your questions.",
    avatar: `${import.meta.env.BASE_URL}copaw-symbol.svg`,
    prompts: [
      {
        value: "让我们开启一段新的旅程吧！",
      },
      {
        value: "能告诉我你有哪些技能吗？",
      },
    ],
  },
  api: {
    baseURL: "",
    token: "",
  },
} as const;

export default defaultConfig;

export type DefaultConfig = typeof defaultConfig;
