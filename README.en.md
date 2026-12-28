# FatePal BodyGraph

[中文說明](README.md) · [FatePal reference](https://fatepal.ai/tools/human-design) · [Download v1.0.0](https://github.com/PRCrecluse/fatepal-bodygraph/archive/refs/tags/v1.0.0.zip)

Trace Human Design gates, channels and connected centers as a graph with Node.js 18+. Provide two lists of activations. A gate present on both sides remains one active vertex.

## Reproduce the example

Run the following in a fresh directory. After cloning, these commands work offline.

```sh
git clone --branch v1.0.0 --depth 1 https://github.com/PRCrecluse/fatepal-bodygraph.git
cd fatepal-bodygraph
node cli.js examples/bridge.json
node cli.js --json - < examples/bridge.json
node --test
```

The [bridge fixture](examples/bridge.json) has five distinct active gates and three defined centers. Channels 2–14 and 1–8 connect Sacral to Throat through the G center. Gate 36 alone cannot complete channel 35–36. Each endpoint can come from either list.

For repeated calls use [FatePal MCP](https://github.com/PRCrecluse/fatepal-mcp) and `trace_channels`. For a project overview see the [developer kit](https://github.com/PRCrecluse/fatepal-devkit). This tool analyzes the supplied graph. It cannot calculate positions from a birth date or establish that a traditional description is accurate.

## Reuse

The [MIT license](LICENSE) applies to this tool. Cite the [software version](CITATION.cff) and the exact input used for a comparison. Keep real birth records and personal exports out of public issues.
