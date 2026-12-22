"""Emerging-skill themes for engineering education.

An editorial reference written for GLIDE. It is not measured demand, a forecast or
live market data, so it carries no score.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class EmergingTheme:
    name: str
    rationale: str
    skills: tuple[str, ...]


EMERGING_THEMES = (
    EmergingTheme(
        "Generative AI and language models",
        "Language models are being built into software, analysis and design tools.",
        ("Generative AI", "LLMs", "Prompt Engineering", "NLP"),
    ),
    EmergingTheme(
        "Running machine learning in production",
        "Models need testing, deployment and monitoring after they are trained.",
        ("MLOps", "Machine Learning", "Docker"),
    ),
    EmergingTheme(
        "Cloud and containers",
        "New software is often built for cloud platforms from the start.",
        ("Cloud Computing", "Docker", "Kubernetes", "Linux"),
    ),
    EmergingTheme(
        "Secure software",
        "Security is expected throughout development, not only at the end.",
        ("Cybersecurity", "REST APIs"),
    ),
    EmergingTheme(
        "Chip design and embedded devices",
        "Connected products combine custom hardware with software.",
        ("VLSI Design", "Verilog", "Embedded C", "Microcontrollers"),
    ),
    EmergingTheme(
        "Electric vehicles and modern power grids",
        "Electric transport and renewable energy depend on power conversion and grid skills.",
        ("Power Electronics", "Power Systems", "MATLAB"),
    ),
    EmergingTheme(
        "Simulation-led design",
        "Parts and structures are tested in software before anything is built.",
        ("Finite Element Analysis", "SolidWorks", "CAD", "AutoCAD"),
    ),
    EmergingTheme(
        "Automated manufacturing",
        "Factories combine automation with data about quality.",
        ("Automation", "Manufacturing Processes", "Quality Control", "Data Analysis"),
    ),
    EmergingTheme(
        "Drones and light aircraft",
        "Smaller aircraft need the same aerodynamics and structures skills as large ones.",
        ("Aerodynamics", "Aircraft Structures", "Flight Mechanics"),
    ),
)
