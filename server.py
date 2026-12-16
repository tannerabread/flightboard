#!/usr/bin/env python3
"""flightboard entry point."""
import argparse
import os
import sys

from flightboard.config import ConfigError, load_config
from flightboard.tracker import Tracker
from flightboard.web import make_server


def main(argv=None):
    here = os.path.dirname(os.path.abspath(__file__))
    p = argparse.ArgumentParser(description="Home flight display backend")
    p.add_argument("--port", type=int, default=None, help="port (default: PORT env, config, or 8080)")
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--config", default=os.path.join(here, "config.json"))
    args = p.parse_args(argv)

    try:
        config = load_config(args.config)
    except ConfigError as e:
        print(f"flightboard: config error: {e}", file=sys.stderr)
        return 2
    port = args.port
    if port is None:
        env = os.environ.get("PORT")
        port = int(env) if env and env.isdigit() else config.port

    tracker = Tracker(config, follow_path=os.path.join(os.path.dirname(os.path.abspath(args.config)), "follow.json"))
    server = make_server(tracker, args.host, port)
    tracker.start()
    print(f"flightboard listening on http://{args.host}:{port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        tracker.stop()
        server.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
