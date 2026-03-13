const debug = {
  enabled: false,

  enable()  { this.enabled = true;  console.info('[debug] enabled');  },
  disable() { this.enabled = false; console.info('[debug] disabled'); },

  log(operation: string, ...args: unknown[]) {
    if (!this.enabled) return;
    console.log(`[${operation}]`, ...args);
  },
};

export default debug;
