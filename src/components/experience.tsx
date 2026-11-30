"use client";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { pad2 } from "@/lib/format";

/** The chapters, oldest first (the book opens on the newest, at the end). */
const experience = [
  {
    organization: "Ariel Premium Supply",
    role: "Software Engineer Intern",
    date: "SUMMERS 2022 & 2023",
    description:
      "Used transfer learning (EfficientNet, PyTorch) on 10K+ U.S. trademark images to flag near-duplicate logos, and added a vector database to the production logo search, with 85% retrieval success. Built a scraping pipeline for 600+ client records a day, saving 15+ hours a week.",
  },
  {
    organization: "NASA & UT Austin",
    role: "Aerospace Research Intern, SEES Program",
    date: "MAY — AUG 2024",
    description:
      "Used k-means clustering and cosine similarity to compare 50+ building materials, finding Portland cement and brick to be 93.5% matches for lunar basalt and regolith for Artemis mission planning. Cataloged 7.9K+ stars from NASA data, and was invited to present at the American Geophysical Union’s 2024 Fall Meeting.",
  },
  {
    organization: "Stanford Code in Place",
    role: "Section Leader",
    date: "APR — JUN 2025",
    description:
      "Selected from a competitive global pool to teach Python through Stanford’s CS106A course, which reaches 40K+ learners. Mentored 15 students through weekly discussion sections, debugging, problem-solving, and detailed code feedback.",
  },
  {
    organization: "Bear Studios",
    role: "Technology Consultant",
    date: "DEC 2023 — APR 2026",
    description:
      "Built a digital placemaking mobile app for 50+ local businesses with React Native, Express, SQL, and AWS, bringing in map APIs, live video, and sensor data. Rebuilt a celebrity gift bag client’s website in Figma and React, featuring 50+ brand partners and 100+ A-list events, including the Grammys and Emmys.",
  },
  {
    organization: "Jane Street",
    role: "Scholar, Academy of Math & Programming",
    date: "JUN — JUL 2026",
    description:
      "200+ hours of advanced coursework in combinatorics, probability, number theory, and algorithms, taught by IMO medalists, plus industry talks on machine learning and financial engineering. Placed in the top five of 78 in an algorithmic trading competition using reinforcement learning and rule-based strategies.",
  },
  {
    organization: "MIT Sloan (CAMS)",
    role: "Undergraduate Research Assistant, Cybersecurity at MIT Sloan",
    date: "SEP 2026 — PRESENT",
    description:
      "Evaluating phishing generation and detection across 8 open-weight and frontier LLMs: how model size and agentic scaffolding change the results, with generator-critic refinement loops built on Hugging Face Transformers and 4-bit quantization.",
  },
];
/**
 * "Places I've learned by doing", laid out as a book: contents on the left,
 * one chapter per page on the right. Arrow keys turn the page.
 */
export default function Experience() {
  const [chapter, setChapter] = useState(experience.length - 1);
  // which way the page turns (picks the turn-forward / turn-backward animation)
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const item = experience[chapter];
  const turn = (next: number) => {
    if (next < 0 || next >= experience.length || next === chapter) return;
    setDirection(next > chapter ? "forward" : "backward");
    setChapter(next);
  };
  return (
    <div className="experience chapter-experience" id="experience">
      <div className="experience-heading">
        <h3>
          A few chapters <em>so far.</em>
        </h3>
      </div>
      <div
        className="chapter-book"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            turn(chapter + 1);
          }
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            turn(chapter - 1);
          }
        }}
      >
        <nav className="chapter-contents" aria-label="Experience chapters">
          <span className="eyebrow">CONTENTS</span>
          <span className="book-title">
            Learning,
            <br />
            <em>by doing.</em>
          </span>
          {experience.map((entry, i) => (
            <button
              key={entry.organization}
              aria-current={chapter === i ? "step" : undefined}
              aria-controls="chapter-page"
              onClick={() => turn(i)}
            >
              <span>{pad2(i + 1)}</span>
              {entry.organization}
            </button>
          ))}
          <span className="book-colophon">
            SERENA HUANG / SELECTED EXPERIENCE
          </span>
        </nav>
        <div className="chapter-right">
          <article
            className={`chapter-page turn-${direction}`}
            id="chapter-page"
            // a new key remounts the page, which replays the page-turn animation
            key={chapter}
            aria-live="polite"
          >
            <span className="chapter-kicker">
              CHAPTER {pad2(chapter + 1)}
            </span>
            <span className="chapter-date">{item.date}</span>
            <h4>{item.organization}</h4>
            <span className="chapter-role">{item.role}</span>
            <p>{item.description}</p>
            <span className="page-number">
              {pad2(chapter + 1)} / {pad2(experience.length)}
            </span>
          </article>
          <div className="chapter-controls">
            <button
              aria-label="Previous chapter"
              disabled={chapter === 0}
              onClick={() => turn(chapter - 1)}
            >
              <ArrowLeft size={16} /> Previous
            </button>
            <button
              aria-label="Next chapter"
              disabled={chapter === experience.length - 1}
              onClick={() => turn(chapter + 1)}
            >
              Next chapter <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
