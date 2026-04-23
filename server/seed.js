import mongoose from "mongoose";
import dotenv from "dotenv";
import Gig from "./src/models/Gig.js"

dotenv.config();

const freelancerId = new mongoose.Types.ObjectId("69e99fe2fc4162493b551dd1");

const images = [
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767434730/aklpttjo2tuqbhzxjnfj.png",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767434608/ixlkwykdudmoxidnvsbe.png",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767350136/pwonmqtdsctdhyq4hvly.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767344569/f5xarwyewwsiak0dwk60.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767348829/cnvrlphkyd7rczo5gwdg.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334855/main-sample.png",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334854/cld-sample-5.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334854/cld-sample-4.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334847/samples/man-portrait.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334847/samples/man-on-a-street.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334848/samples/chair-and-coffee-table.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334846/samples/man-on-a-escalator.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334845/samples/breakfast.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334845/samples/smile.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334843/samples/two-ladies.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334838/samples/food/spices.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334837/samples/imagecon-group.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334839/samples/landscapes/nature-mountains.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334837/samples/ecommerce/leather-bag-gray.jpg",
  "https://res.cloudinary.com/dvcyec3oo/image/upload/v1767334836/samples/landscapes/beach-boat.jpg"
];

const categories = [
  "web-development",
  "mobile-development",
  "ui-ux-design",
  "graphic-design",
  "content-writing",
  "digital-marketing",
  "video-editing",
  "data-science",
  "photography",
  "music-audio",
  "other"
];

const gigs = images.map((img, index) => ({
  freelancerId,
  title: `Professional service #${index + 1}`,
  description: `High-quality service tailored to client needs. Gig number ${index + 1}.`,
  category: categories[index % categories.length],
  tags: [
    "service",
    "freelance",
    categories[index % categories.length],
    `tag${index + 1}`
  ],
  packages: [
    {
      name: "basic",
      description: "Basic package",
      price: 1000 + index * 500,
      deliveryDays: 2 + (index % 5),
      revisions: 1 + (index % 3),
      features: []
    },
    {
      name: "standard",
      description: "Standard package",
      price: 3000 + index * 700,
      deliveryDays: 4 + (index % 5),
      revisions: 2 + (index % 3),
      features: []
    },
    {
      name: "premium",
      description: "Premium package",
      price: 6000 + index * 1000,
      deliveryDays: 6 + (index % 5),
      revisions: 3 + (index % 3),
      features: []
    }
  ],
  gallery: [img],
  requirements: "Please provide clear requirements before starting.",
  status: "active",
  stats: {
    views: Math.floor(Math.random() * 100),
    orders: Math.floor(Math.random() * 10),
    rating: (Math.random() * 5).toFixed(1),
    ratingCount: Math.floor(Math.random() * 20)
  }
}));

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Connected to DB");

    // ⚠️ optional: clear old data
    await Gig.deleteMany();

    await Gig.insertMany(gigs);

    console.log("✅ 20 Gigs inserted successfully");
    process.exit();
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    process.exit(1);
  }
};

seedDB();