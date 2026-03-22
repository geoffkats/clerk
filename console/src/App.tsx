import { createGlobalStyle } from "antd-style";
import { ConfigProvider, bailianTheme } from "@agentscope-ai/design";
import { theme as antdTheme } from "antd";
import { BrowserRouter } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import { ThemeProvider, useTheme } from "./styles/ThemeContext";
import "./styles/layout.css";
import "./styles/form-override.css";

const GlobalStyle = createGlobalStyle`
* {
  margin: 0;
  box-sizing: border-box;
}
`;

function ThemedApp() {
  const { mode } = useTheme();
  const algorithm =
    mode === "dark" ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm;

  return (
    <ConfigProvider
      {...bailianTheme}
      prefix="copaw"
      prefixCls="copaw"
      theme={{ ...bailianTheme.theme, algorithm }}
    >
      <MainLayout />
    </ConfigProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <GlobalStyle />
      <ThemeProvider>
        <ThemedApp />
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
