export const pythonLessons = [
    {
        id: "running-total",
        label: "Running total",
        summary: "Add each number to a total, then return the result.",
        source: `def running_total(numbers):
    total = 0
    for number in numbers:
        total += number
    return total
`,
        entry: "running_total",
        args: "[[3, 5, 2, 8]]",
        time: "O(n)",
        space: "O(1)",
        input: "n is the number of items in numbers.",
        reason: "The loop visits each number once. Only the current number and the running total are stored as it goes.",
    },
    {
        id: "binary-search",
        label: "Binary search",
        summary: "Find a target in a sorted list by checking the middle and discarding half at each step.",
        source: `def binary_search(numbers, target):
    left = 0
    right = len(numbers) - 1

    while left <= right:
        middle = (left + right) // 2
        if numbers[middle] == target:
            return middle
        if numbers[middle] < target:
            left = middle + 1
        else:
            right = middle - 1

    return -1
`,
        entry: "binary_search",
        args: "[[1, 3, 5, 7, 9, 11, 13], 11]",
        time: "O(log n)",
        space: "O(1)",
        input: "n is the number of items in the sorted list.",
        reason: "Each unsuccessful comparison halves the remaining search range. A few indices track that range without copying the list.",
    },
    {
        id: "pairs",
        label: "Count pairs",
        summary: "Count every pair made by taking one item from each of two lists.",
        source: `def count_pairs(left, right):
    pairs = 0
    for first in left:
        for second in right:
            pairs += 1
    return pairs
`,
        entry: "count_pairs",
        args: '[[1, 2, 3], ["a", "b"]]',
        time: "O(n × m)",
        space: "O(1)",
        input: "n and m are the lengths of the two lists. If both lengths are n, time is O(n²).",
        reason: "The inner loop scans the entire right list for every item from the left list. The program counts pairs without building a list of them.",
    },
    {
        id: "recursion",
        label: "Recursive sum",
        summary: "Add the integers from 1 to n by asking the same function to solve a smaller problem.",
        source: `def recursive_sum(n):
    if n <= 0:
        return 0
    smaller_sum = recursive_sum(n - 1)
    return n + smaller_sum
`,
        entry: "recursive_sum",
        args: "[4]",
        time: "O(n)",
        space: "O(n)",
        input: "n is the nonnegative starting integer.",
        reason: "Each call decreases n by one. All active calls stay on the stack until the base case returns, then each adds its own n.",
    },
]

export function matchingLesson(source, entry) {
    return pythonLessons.find(lesson => lesson.source.trim() === source.trim() && lesson.entry === entry)
}
