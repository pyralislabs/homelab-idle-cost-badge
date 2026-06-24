export interface CliArgs {
  idleWatts: string;
  ratePerKwh: string;
  currency?: string;
  hoursPerYear?: string;
  label?: string;
  color?: string;
  format?: string;
  endpoint?: string;
  link?: string;
  noLink?: boolean;
  output?: string;
  force?: boolean;
  help?: boolean;
  version?: boolean;
}

export function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { idleWatts: "", ratePerKwh: "" };

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];

    switch (arg) {
      case "--help":
        args.help = true;
        break;
      case "--version":
        args.version = true;
        break;
      case "--watts":
        args.idleWatts = argv[++i] ?? "";
        break;
      case "--rate":
        args.ratePerKwh = argv[++i] ?? "";
        break;
      case "--currency":
        args.currency = argv[++i];
        break;
      case "--hours-per-year":
        args.hoursPerYear = argv[++i];
        break;
      case "--label":
        args.label = argv[++i];
        break;
      case "--color":
        args.color = argv[++i];
        break;
      case "--format":
        args.format = argv[++i];
        break;
      case "--endpoint":
        args.endpoint = argv[++i];
        break;
      case "--link":
        args.link = argv[++i];
        break;
      case "--no-link":
        args.noLink = true;
        break;
      case "--output":
        args.output = argv[++i];
        break;
      case "--force":
        args.force = true;
        break;
      default:
        if (arg.startsWith("--")) {
          throw new Error(`Unknown option: ${arg}`);
        }
        break;
    }
  }

  return args;
}
