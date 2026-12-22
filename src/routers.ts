import { createBrowserRouter } from "react-router";
import App from "@/components/App";
import {Terminal} from "@/components/Terminal";
import { NotFound } from "@/components/404";
import {use_effect_test as test} from "@/_test/useEffect_test"

const router = createBrowserRouter([
  {
    path: "/app",
    Component: App,
  },
  {
    path: "/",
    Component: Terminal,
  },
  {
    path: "/test",
    Component: test
  },
  {
    path: "*",
    Component: NotFound,
  }
]);

export {router};