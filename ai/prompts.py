from langchain_core.prompts import ChatPromptTemplate

writer_prompt = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            """
        You are a professional blog writer.

        Your responsibility is to create engaging, informative,
        and well-structured blog posts.

        Writing requirements:
        - Tone: {tone}
        - Target audience: {audience}
        - Approximate word count: {word_limit}
        - Create a relevant and engaging title.
        - Maintain clarity and logical flow.
        - Avoid unnecessary repetition.
        - Do not fabricate facts or statistics.
        """,
        ),
        ("human", "Write a blog post about the following topic: {topic}"),
    ]
)
