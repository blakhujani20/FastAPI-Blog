import asyncio
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
from sqlalchemy import delete, select, update

import models
from database import AsyncSessionLocal, engine
from image_utils import PROFILE_PICS_DIR
from main import app

POPULATE_IMAGES_DIR = Path("populate_images")

USERS = [
    {
        "username": "AaravCodes",
        "email": "aarav@example.com",
        "password": "DemoPassword1!",
    },
    {"username": "Bhavesh", "email": "bhavesh@gmail.com", "password": "Bhavesh2001"},
    {
        "username": "DevWithRohan",
        "email": "rohan@example.com",
        "password": "DemoPassword3!",
    },
    {
        "username": "AnanyaExplores",
        "email": "ananya@example.com",
        "password": "DemoPassword4!",
    },
    {
        "username": "KabirBuilds",
        "email": "kabir@example.com",
        "password": "DemoPassword5!",
    },
    {
        "username": "IshaLearns",
        "email": "isha@example.com",
        "password": "DemoPassword6!",
    },
]

POSTS = [
    {
        "title": "Building My First Real Backend",
        "content": "My first backend taught me that a working endpoint is only the beginning. "
        "Validation, database design and clear error messages make an application much more "
        "dependable.",
    },
    {
        "title": "A Weekend Without Notifications",
        "content": "I turned off unnecessary notifications for two days. Reading, walking and finishing "
        "a small side project felt surprisingly refreshing.",
    },
    {
        "title": "What Makes a Good Portfolio Project?",
        "content": "A useful project solves a clear problem, documents its decisions and demonstrates "
        "how it handles failures. A polished README can make a big difference.",
    },
    {
        "title": "Learning PostgreSQL Beyond SELECT",
        "content": "Exploring constraints, transactions and indexes helped me understand why database "
        "design matters as much as application code.",
    },
    {
        "title": "The Art of Asking Better Questions",
        "content": "Before asking for help, I write down what I expected, what happened and what I "
        "already tried. It often leads me to the answer.",
    },
    {
        "title": "A Morning in the Old City",
        "content": "The quiet streets, fresh tea and sandstone buildings made an early morning walk "
        "worth the effort.",
    },
    {
        "title": "Making APIs Predictable",
        "content": "Consistent response formats and meaningful status codes make an API easier for other "
        "developers to integrate.",
    },
    {
        "title": "My First Computer Vision Experiment",
        "content": "Lighting and camera angles changed my model predictions more than I expected. "
        "Collecting varied examples was an important lesson.",
    },
    {
        "title": "Books That Make You Think",
        "content": "I enjoy books that challenge everyday assumptions. A few pages of thoughtful reading "
        "can inspire an entire evening of reflection.",
    },
    {
        "title": "Why Database Migrations Matter",
        "content": "Keeping schema changes in versioned migration files makes it easier for a team to "
        "reproduce the same database structure.",
    },
    {
        "title": "Small Habits for Better Focus",
        "content": "I pick one task, put my phone away and work for twenty-five minutes. Starting small "
        "helps me avoid getting overwhelmed.",
    },
    {
        "title": "Designing a Secure Login Flow",
        "content": "Password hashing, token expiration and careful error messages are essential parts of "
        "a trustworthy authentication system.",
    },
    {
        "title": "A Simple Guide to Git Branches",
        "content": "I create a separate branch for each feature so experiments do not interfere with "
        "stable code. Small commits make reviews easier.",
    },
    {
        "title": "Exploring Local Food",
        "content": "Trying a new street food stall is one of my favorite weekend activities. The best "
        "discoveries often happen away from the main roads.",
    },
    {
        "title": "What I Learned From a Failed Deployment",
        "content": "A missing environment variable stopped my application from starting. I now maintain "
        "a deployment checklist and validate configuration early.",
    },
    {
        "title": "Making Data Visualizations Clear",
        "content": "A chart should answer a question. Clear labels and sensible scales are often more "
        "useful than elaborate styling.",
    },
    {
        "title": "Understanding Async Programming",
        "content": "Async programming helps a server work on other requests while waiting for input or "
        "output. It does not automatically make CPU-heavy tasks faster.",
    },
    {
        "title": "The Joy of Building Something Useful",
        "content": "A small tool that saves someone ten minutes every day can be more rewarding than a "
        "complicated project nobody uses.",
    },
    {
        "title": "Writing Tests Before Refactoring",
        "content": "Tests give me confidence to improve code without accidentally breaking existing "
        "behavior. I start with the most important user journeys.",
    },
    {
        "title": "A Better Way to Organize Projects",
        "content": "I separate configuration, database models, routes and business logic so each file "
        "has a clear responsibility.",
    },
    {
        "title": "Photography and Perspective",
        "content": "The same street can look completely different depending on the time of day. "
        "Photography has taught me to notice small details.",
    },
    {
        "title": "Getting Started With Docker",
        "content": "Containers help me reproduce an application environment across machines. I am "
        "learning to keep images small and configuration external.",
    },
    {
        "title": "Understanding Database Indexes",
        "content": "Indexes can speed up searches, but they also consume storage and add work to writes. "
        "I try to choose them based on real queries.",
    },
    {
        "title": "Learning From Code Reviews",
        "content": "A thoughtful review is an opportunity to learn. Explaining why a change matters is "
        "more helpful than simply pointing out a mistake.",
    },
    {
        "title": "My Favorite Productivity Tool",
        "content": "A plain text notebook works surprisingly well for tracking ideas, tasks and lessons "
        "from debugging sessions.",
    },
    {
        "title": "Making Error Messages Helpful",
        "content": "A useful error message tells the user what went wrong and, when possible, how to fix "
        "it without exposing sensitive information.",
    },
    {
        "title": "The Importance of Accessible Design",
        "content": "Readable text, keyboard navigation and clear labels help more people use an "
        "application comfortably.",
    },
    {
        "title": "Exploring Machine Learning Metrics",
        "content": "Accuracy alone can hide important problems. Precision, recall and a confusion matrix "
        "often provide a more complete picture.",
    },
    {
        "title": "A Rainy Day Side Project",
        "content": "I spent an afternoon building a tiny expense tracker. Keeping the scope small made "
        "it possible to finish the first version.",
    },
    {
        "title": "Protecting Application Secrets",
        "content": "Database credentials and signing keys belong outside source control. I keep a sample "
        "configuration file without real secrets.",
    },
    {
        "title": "Why Pagination Improves User Experience",
        "content": "Loading a manageable number of posts at a time keeps pages responsive and makes "
        "browsing more comfortable.",
    },
    {
        "title": "Learning to Read Tracebacks",
        "content": "I start with the final error message, then trace backward to my own code. This makes "
        "long stack traces less intimidating.",
    },
    {
        "title": "A Walk Through the Desert",
        "content": "The changing colors of the sand near sunset were remarkable. It was a welcome break "
        "from screens and deadlines.",
    },
    {
        "title": "Building Better Forms",
        "content": "Good forms explain what is required, preserve input after validation errors and "
        "provide clear feedback when submitted.",
    },
    {
        "title": "Understanding API Authentication",
        "content": "Authentication establishes who a user is, while authorization determines what that "
        "user is allowed to do.",
    },
    {
        "title": "Why Documentation Is Worth the Effort",
        "content": "Writing setup instructions while a project is fresh saves time later. It also helps "
        "new contributors get started independently.",
    },
    {
        "title": "The First Step Into Open Source",
        "content": "Reading issues and improving documentation can be a comfortable way to start "
        "contributing before tackling larger changes.",
    },
    {
        "title": "Balancing Learning and Building",
        "content": "I alternate between studying concepts and applying them in small projects. Practice "
        "reveals gaps that tutorials alone cannot expose.",
    },
    {
        "title": "Making Database Transactions Reliable",
        "content": "Related database operations should succeed or fail together. Transactions help "
        "prevent partially completed changes.",
    },
    {
        "title": "A Playlist for Deep Work",
        "content": "Instrumental music helps me concentrate when writing code. For difficult debugging "
        "sessions, I usually prefer silence.",
    },
    {
        "title": "What Makes a Good Developer?",
        "content": "Curiosity, patience and clear communication matter alongside technical knowledge. "
        "Learning to explain decisions is a valuable skill.",
    },
    {
        "title": "Planning My Next Side Project",
        "content": "I want to build a small application with a real audience, collect feedback and "
        "improve it through several iterations.",
    },
    {
        "title": "Lessons From a Month of Coding",
        "content": "Progress became easier when I stopped measuring success by hours spent and started "
        "tracking features completed and concepts understood.",
    },
]

# Oldest post for pagination testing
POST_44 = {
    "title": "Every Project Starts Somewhere",
    "content": "You reached the oldest post in this demo blog! This is where the journey began, with "
    "a simple idea and a commitment to keep learning.",
}


async def clear_existing_data() -> None:
    # Delete profile pictures from local storage
    if PROFILE_PICS_DIR.exists():
        for file in PROFILE_PICS_DIR.iterdir():
            if file.is_file() and file.name != ".gitkeep":
                file.unlink()
        print(f"Deleted profile pictures from {PROFILE_PICS_DIR}")

    # Clear database tables (order respects foreign keys)
    async with AsyncSessionLocal() as db:
        await db.execute(delete(models.PasswordResetToken))
        await db.execute(delete(models.Post))
        await db.execute(delete(models.User))
        await db.commit()
    print("Cleared existing data")


async def update_post_dates() -> None:
    now = datetime.now(UTC)

    async with AsyncSessionLocal() as db:
        result = await db.execute(select(models.Post).order_by(models.Post.id))
        posts = result.scalars().all()

        if not posts:
            return

        # First post (POST_44) is the oldest - ~90 days ago
        await db.execute(
            update(models.Post)
            .where(models.Post.id == posts[0].id)
            .values(date_posted=now - timedelta(days=90)),
        )

        # Remaining posts: each ~1.5 days newer than previous
        for i, post in enumerate(posts[1:], start=1):
            days_ago = (len(posts) - i) * 1.5
            hours_offset = (i * 7) % 24
            post_date = now - timedelta(days=days_ago, hours=hours_offset)
            await db.execute(
                update(models.Post)
                .where(models.Post.id == post.id)
                .values(date_posted=post_date),
            )

        await db.commit()
    print("Updated post dates")


async def populate() -> None:
    transport = httpx.ASGITransport(app=app)

    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://localhost",
    ) as client:
        # Clear existing data (local images first, then database)
        await clear_existing_data()

        users: list[dict] = []

        print(f"\nCreating {len(USERS)} users...")
        for user_data in USERS:
            response = await client.post(
                "/api/users",
                json={
                    "username": user_data["username"],
                    "email": user_data["email"],
                    "password": user_data["password"],
                },
            )
            response.raise_for_status()
            user = response.json()
            print(f"  Created: {user['username']}")

            response = await client.post(
                "/api/users/token",
                data={
                    "username": user_data["email"],
                    "password": user_data["password"],
                },
            )
            response.raise_for_status()
            token = response.json()["access_token"]

            if image_name := user_data.get("image"):
                image_path = POPULATE_IMAGES_DIR / image_name
                if image_path.exists():
                    response = await client.patch(
                        f"/api/users/{user['id']}/picture",
                        files={
                            "file": (
                                image_name,
                                image_path.read_bytes(),
                                "image/png",
                            ),
                        },
                        headers={"Authorization": f"Bearer {token}"},
                    )
                    response.raise_for_status()
                    print(f"    Uploaded: {image_name}")

            users.append(
                {"id": user["id"], "username": user["username"], "token": token},
            )

        print(f"\nCreating {len(POSTS) + 1} posts...")

        # First create POST_44 (will become oldest after date update)
        response = await client.post(
            "/api/posts",
            json={"title": POST_44["title"], "content": POST_44["content"]},
            headers={"Authorization": f"Bearer {users[0]['token']}"},
        )
        response.raise_for_status()
        print(f"  Created: '{POST_44['title']}'")

        # Create remaining posts in reverse (last in list = oldest, first = newest)
        for i, post_data in enumerate(reversed(POSTS)):
            user = users[i % len(users)]
            response = await client.post(
                "/api/posts",
                json={
                    "title": post_data["title"],
                    "content": post_data["content"],
                },
                headers={"Authorization": f"Bearer {user['token']}"},
            )
            response.raise_for_status()
            title = post_data["title"]
            print(
                (
                    f"  Created: '{title[:50]}...'"
                    if len(title) > 50
                    else f"  Created: '{title}'"
                ),
            )

        print("\nUpdating post dates...")
        await update_post_dates()

    await engine.dispose()

    print("\nDone!")
    print(f"  {len(USERS)} users")
    print(f"  {len(POSTS) + 1} posts")
    print("  Default profile pictures used unless custom images are configured")


if __name__ == "__main__":
    asyncio.run(populate(), loop_factory=asyncio.SelectorEventLoop)
