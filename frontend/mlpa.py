CHUNK_SIZE = 7
OVERLAP_WORDS = 2
MOVE_FORWARD = CHUNK_SIZE - OVERLAP_WORDS


def create_chunks(sentence):
	words = sentence.split()
	chunks = []
	start = 0

	# Move forward by 5 words so every chunk overlaps the previous one by 2 words.
	while start + CHUNK_SIZE <= len(words):
		chunk = words[start:start + CHUNK_SIZE]
		chunks.append(" ".join(chunk))
		start += MOVE_FORWARD

	return chunks


if __name__ == "__main__":
	sentence = input("Enter a sentence: ")
	words = sentence.split()

	if len(words) == 0:
		print("You did not enter a sentence.")
	elif len(words) < 7:
		print("The sentence must contain at least 7 words.")
	else:
		chunks = create_chunks(sentence)
		for number, chunk in enumerate(chunks, start=1):
			print(f"Chunk {number}: {chunk}")
