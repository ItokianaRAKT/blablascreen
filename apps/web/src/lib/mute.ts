/** Stops the app from hearing its own voice, without giving the microphone back. */
export class MuteSwitch extends EventTarget {
  #isMuted = false;

  get isMuted() {
    return this.#isMuted;
  }

  set(isMuted: boolean) {
    if (isMuted === this.#isMuted) return;
    this.#isMuted = isMuted;
    this.dispatchEvent(new Event("change"));
  }
}
