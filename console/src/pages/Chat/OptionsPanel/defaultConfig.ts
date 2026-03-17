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
    greeting: "Hi, I am Clerk. What are we getting done today?",
    description:
      "I can research, execute tasks, and keep your workflows moving.",
    avatar: `${import.meta.env.BASE_URL}copaw-symbol.svg`,
    prompts: [
      {
        value: "Plan my priorities for today and suggest the best first step.",
      },
      {
        value: "Show me what you can do and which tools you will use.",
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
