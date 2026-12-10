import { createBrowserRouter } from "react-router";
import App from "@/components/App";
import {Tmp} from "@/components/TempComponent";
import { NotFound } from "@/components/404";

const router = createBrowserRouter([
  {
    path: "/app",
    Component: App,
  },
  {
    path: "/",
    Component: Tmp,
  },
  {
    path: "*",
    Component: NotFound,
  }
]);

export {router};