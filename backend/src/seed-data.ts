// SIMULATED DATA. Every person, company, city, project and post here is invented.

export const skills = [
  ["TypeScript", "Language"],
  ["Go", "Language"],
  ["Java", "Language"],
  ["Python", "Language"],
  ["PostgreSQL", "Database"],
  ["Redis", "Database"],
  ["Kafka", "Messaging"],
  ["RabbitMQ", "Messaging"],
  ["Docker", "Platform"],
  ["Kubernetes", "Platform"],
  ["GraphQL", "API"],
  ["gRPC", "API"],
] as const;

type SeedDeveloper = {
  name: string;
  headline: string;
  city: string;
  bio: string;
  skills: string[]; // always 4
  projects: string[];
  /** [company, role, start year, end year or null for "now"] */
  experience: [string, string, number, number | null][];
  posts: string[];
};

export const developers: SeedDeveloper[] = [
  {
    name: "Pixel McStack",
    headline: "Backend developer who names every cat after a port",
    city: "Port Localhost",
    bio: "Pixel is a fictional developer from Port Localhost, a town that does not exist. Pixel works mostly with TypeScript and PostgreSQL, and writes about it on an invented blog.",
    skills: ["TypeScript", "PostgreSQL", "GraphQL", "Docker"],
    projects: ["Tiny Teapot API", "Queue for Sleepy Robots", "Moon Weather Service", "Cat Port Registry"],
    experience: [
      ["Imaginary Cloud Co", "Backend Engineer", 2023, null],
      ["Paper Plane Labs", "Junior Developer", 2021, 2023],
    ],
    posts: ["Why my cache lied to me", "A love letter to foreign keys"],
  },
  {
    name: "Ada Loopwell",
    headline: "API developer, tea first and tests second",
    city: "Looptown",
    bio: "Ada is a fictional developer from Looptown, a town that does not exist. Ada works mostly with Go and gRPC, and writes about it on an invented blog.",
    skills: ["Go", "gRPC", "Redis", "Kubernetes"],
    projects: ["Biscuit Tracker", "Cloud Shaped Clock", "Polite Rate Limiter", "Loop Counter"],
    experience: [
      ["Teacup Systems", "API Engineer", 2022, null],
      ["Fictional Freight", "Intern", 2021, 2022],
    ],
    posts: ["Loops I have known", "Retries need manners"],
  },
  {
    name: "Nullan Pointerson",
    headline: "Java developer, always checks for null",
    city: "Exception Falls",
    bio: "Nullan is a fictional developer from Exception Falls, a town that does not exist. Nullan works mostly with Java and Kafka, and writes about it on an invented blog.",
    skills: ["Java", "Kafka", "PostgreSQL", "Docker"],
    projects: ["Null Museum", "Event Log for Snails", "Parcel Pretender", "Stack Trace Poems"],
    experience: [
      ["Snail Mail Inc", "Java Developer", 2020, null],
      ["Pretend Bank", "Trainee", 2019, 2020],
    ],
    posts: ["The day null won", "Offsets for beginners"],
  },
  {
    name: "Cassie Miss",
    headline: "Caching fan, sometimes stale",
    city: "Evictionville",
    bio: "Cassie is a fictional developer from Evictionville, a town that does not exist. Cassie works mostly with Redis and Go, and writes about it on an invented blog.",
    skills: ["Redis", "Go", "TypeScript", "Docker"],
    projects: ["Warm Cache Oven", "Stale Bread Finder", "Key Name Generator", "Tiny CDN Toy"],
    experience: [
      ["Oven Fresh Data", "Platform Developer", 2022, null],
      ["Toy Town Tech", "Developer", 2020, 2022],
    ],
    posts: ["Cache me if you can", "Naming keys is hard"],
  },
  {
    name: "Dee Bugsworth",
    headline: "Finds bugs, keeps some as pets",
    city: "Breakpoint Bay",
    bio: "Dee is a fictional developer from Breakpoint Bay, a town that does not exist. Dee works mostly with Python and PostgreSQL, and writes about it on an invented blog.",
    skills: ["Python", "PostgreSQL", "RabbitMQ", "Docker"],
    projects: ["Bug Zoo", "Rubber Duck Hotline", "Slow Query Garden", "Retry Rabbit"],
    experience: [
      ["Rubber Duck Partners", "Backend Developer", 2021, null],
      ["Ladybug Labs", "Tester", 2019, 2021],
    ],
    posts: ["Ask the duck first", "Indexes in the garden"],
  },
  {
    name: "Quentin Queue",
    headline: "Waits patiently, in order",
    city: "Fifo Heights",
    bio: "Quentin is a fictional developer from Fifo Heights, a town that does not exist. Quentin works mostly with RabbitMQ and Java, and writes about it on an invented blog.",
    skills: ["RabbitMQ", "Java", "Kafka", "Kubernetes"],
    projects: ["Bakery Line Simulator", "Dead Letter Office", "Ticket Number Nine", "Fair Turnstile"],
    experience: [
      ["Orderly Orders Ltd", "Messaging Engineer", 2021, null],
      ["Bakery Bytes", "Developer", 2018, 2021],
    ],
    posts: ["Life in a queue", "Dead letters are not dead"],
  },
  {
    name: "Shardy O'Partition",
    headline: "Splits data and pizza evenly",
    city: "Hash Harbor",
    bio: "Shardy is a fictional developer from Hash Harbor, a town that does not exist. Shardy works mostly with PostgreSQL and Go, and writes about it on an invented blog.",
    skills: ["PostgreSQL", "Go", "Kafka", "Kubernetes"],
    projects: ["Pizza Slicer DB", "Hash Ring Bracelet", "Even Split Bill", "Hot Partition Fan"],
    experience: [
      ["Slice of Data", "Database Engineer", 2020, null],
      ["Harbor Hoax", "Developer", 2018, 2020],
    ],
    posts: ["Pizza and partitions", "Hot keys burn fingers"],
  },
  {
    name: "Tess Coverage",
    headline: "Writes the test before breakfast",
    city: "Greenbuild",
    bio: "Tess is a fictional developer from Greenbuild, a town that does not exist. Tess works mostly with TypeScript and Python, and writes about it on an invented blog.",
    skills: ["TypeScript", "Python", "GraphQL", "Docker"],
    projects: ["Flaky Test Trap", "Mock Turtle Server", "Green Tick Collector", "Snapshot Album"],
    experience: [
      ["Turtle Mockups", "Quality Engineer", 2022, null],
      ["Pretend Pipelines", "Developer", 2020, 2022],
    ],
    posts: ["Trust the red test", "Mocks are not magic"],
  },
  {
    name: "Contessa Tainer",
    headline: "Ships everything in boxes",
    city: "Dockside",
    bio: "Contessa is a fictional developer from Dockside, a town that does not exist. Contessa works mostly with Docker and Kubernetes, and writes about it on an invented blog.",
    skills: ["Docker", "Kubernetes", "Go", "Redis"],
    projects: ["Whale Watcher", "Box Inside Box", "Pod Gardener", "Layer Cake Builder"],
    experience: [
      ["Boxed Goods Online", "Platform Engineer", 2021, null],
      ["Whale Tales", "Developer", 2019, 2021],
    ],
    posts: ["Small images, small worries", "My pod ran away"],
  },
  {
    name: "Graphie Nodesworth",
    headline: "Connects dots for a living",
    city: "Edge City",
    bio: "Graphie is a fictional developer from Edge City, a town that does not exist. Graphie works mostly with GraphQL and TypeScript, and writes about it on an invented blog.",
    skills: ["GraphQL", "TypeScript", "PostgreSQL", "Redis"],
    projects: ["Family Tree of Socks", "Recipe Graph", "Bus Stop Explorer", "Friend of a Friend"],
    experience: [
      ["Dotted Line Studio", "API Developer", 2023, null],
      ["Sock Search", "Intern", 2022, 2023],
    ],
    posts: ["Ask only for what you need", "Socks form a graph"],
  },
  {
    name: "Mona Lith",
    headline: "One repo, one deploy, zero regrets",
    city: "Big Rock",
    bio: "Mona is a fictional developer from Big Rock, a town that does not exist. Mona works mostly with Java and PostgreSQL, and writes about it on an invented blog.",
    skills: ["Java", "PostgreSQL", "Redis", "Docker"],
    projects: ["One Big Jar", "Module Hotel", "Calm Release Bell", "Stone Tablet Notes"],
    experience: [
      ["Solid Rock Software", "Senior Developer", 2017, null],
      ["Pebble Projects", "Developer", 2014, 2017],
    ],
    posts: ["In praise of one deploy", "Modules before services"],
  },
  {
    name: "Asa Synclair",
    headline: "Promises to call back later",
    city: "Await Springs",
    bio: "Asa is a fictional developer from Await Springs, a town that does not exist. Asa works mostly with Python and RabbitMQ, and writes about it on an invented blog.",
    skills: ["Python", "RabbitMQ", "Kafka", "gRPC"],
    projects: ["Call Me Back", "Event Postcard", "Patient Worker Pool", "Eventually Lunch"],
    experience: [
      ["Later Gator Apps", "Backend Developer", 2022, null],
      ["Postcard Platform", "Junior Developer", 2020, 2022],
    ],
    posts: ["I promise, eventually", "Workers need rest"],
  },
];
