import React from "react";
import ReactDOM from "react-dom/client";
import { App as AntApp } from "antd";
import viVN from "antd/locale/vi_VN";
import "dayjs/locale/vi";
import App from "./App";
import { AuthProvider } from "./auth";
import { ThemeProvider } from "./theme";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider
      locale={viVN}
      token={{
        colorPrimary: "#d9381e",
        colorLink: "#c2321a",
        borderRadius: 10,
        fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        fontSize: 15
      }}
      darkToken={{ colorLink: "#ff8f70", colorBgBase: "#17110e" }}
    >
      <AntApp>
        <AuthProvider>
          <App />
        </AuthProvider>
      </AntApp>
    </ThemeProvider>
  </React.StrictMode>
);
