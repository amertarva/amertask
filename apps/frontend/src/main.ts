import { mount } from "svelte";
import "./app.css";
import { themeState } from "$lib/state/theme.svelte";
import { router } from "$lib/router/router.svelte";
import App from "./App.svelte";

themeState.init();
router.init();

const app = mount(App, {
  target: document.getElementById("app")!,
});

export default app;
