type Tag = "BOOT" | "GRAPHQL" | "REST" | "SQL" | "LIMIT" | "PUBSUB";

// Fixed-width tags keep the lines aligned, so the logs are easy to read on video.
export function log(tag: Tag, message: string): void {
  console.log(`${`[${tag}]`.padEnd(10)} ${message}`);
}
