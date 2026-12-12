export const pythonLessons = [
    {
        id: "running-total",
        inputSizes: [["numbers", "n", "item"]],
        label: "Running total",
        summary: "Add each number to a total, then return the result.",
        benefit: "Keeps one total as each number arrives.",
        useCase: "Add up prices in a shopping cart.",
        source: `def running_total(numbers):
    total = 0
    for number in numbers:
        total += number
    return total
`,
        entry: "running_total",
        call: `running_total([3, 5, 2, 8])`,
        defaultInputLabel: "Four positive numbers",
        scenarios: [
            { label: "Includes a negative number", call: "running_total([3, -5, 2, 8])" },
            { label: "Empty list", call: "running_total([])" },
        ],
        time: "O(n)",
        space: "O(1)",
        input: "n is the number of items in numbers.",
        reason: "The loop visits each number once. Only the current number and the running total are stored as it goes.",
    },
    {
        id: "binary-search",
        inputSizes: [["numbers", "n", "item"]],
        label: "Binary search",
        group: "Search and sort",
        summary: "Find a target in a sorted list by checking the middle and discarding half at each step.",
        benefit: "Cuts the search area in half at each check when the data is sorted.",
        useCase: "Find a date in a list of records sorted by day.",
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
        call: `binary_search([1, 3, 5, 7, 9, 11, 13], 11)`,
        defaultInputLabel: "Target 11",
        scenarios: [
            { label: "Target 7", call: `binary_search([1, 3, 5, 7, 9, 11, 13], 7)` },
            { label: "Target 8", call: `binary_search([1, 3, 5, 7, 9, 11, 13], 8)` },
        ],
        time: "O(log n)",
        space: "O(1)",
        input: "n is the number of items in the sorted list.",
        reason: "Each unsuccessful comparison halves the remaining search range. A few indices track that range without copying the list.",
    },
    {
        id: "pairs",
        inputSizes: [["left", "n", "item"], ["right", "m", "item"]],
        label: "Nested loops",
        summary: "Count every pair made by taking one item from each of two lists.",
        benefit: "Checks every combination from two lists.",
        useCase: "Count the possible outfits from a list of shirts and a list of pants.",
        source: `def count_pairs(left, right):
    pairs = 0
    for first in left:
        for second in right:
            pairs += 1
    return pairs
`,
        entry: "count_pairs",
        call: `count_pairs([1, 2, 3], ["a", "b"])`,
        time: "O(n × m)",
        space: "O(1)",
        input: "n and m are the lengths of the two lists. If both lengths are n, time is O(n²).",
        reason: "The inner loop scans the entire right list for every item from the left list. The program counts pairs without building a list of them.",
    },
    {
        id: "recursion",
        inputSizes: [["n", "n", "integer"]],
        label: "Recursive sum",
        group: "Algorithm patterns",
        summary: "Add the integers from 1 to n by asking the same function to solve a smaller problem.",
        benefit: "Shows how a problem can be broken into smaller versions of itself.",
        useCase: "Use the same pattern to add up file sizes across nested folders.",
        source: `def recursive_sum(n):
    if n <= 0:
        return 0
    smaller_sum = recursive_sum(n - 1)
    return n + smaller_sum
`,
        entry: "recursive_sum",
        call: `recursive_sum(4)`,
        time: "O(n)",
        space: "O(n)",
        input: "n is the nonnegative starting integer.",
        reason: "Each call decreases n by one. All active calls stay on the stack until the base case returns, then each adds its own n.",
    },
    {
        id: "shared-list",
        inputSizes: [["items", "n", "item"]],
        label: "List assignment and copying",
        summary: "Follow three names and see which lists change after one item is added.",
        benefit: "Lets you choose whether changes should be shared or kept in a separate list.",
        useCase: "Copy a guest list so you can add names to a draft without editing the original.",
        source: `def shared_list(items, new_item):
    same_list = items
    copied_list = items.copy()
    same_list.append(new_item)
    print("Original:", items)
    print("Copy:", copied_list)
    return copied_list
`,
        entry: "shared_list",
        call: `shared_list(["tea", "milk"], "coffee")`,
        time: "O(n)",
        space: "O(n)",
        input: "n is the number of items in the starting list, assuming each item's printed text has bounded length.",
        reason: "Assigning a second name is constant work. Copying takes one slot per item, and printing visits the items.",
    },
    {
        id: "guard",
        label: "Exception handling",
        summary: "See an error skip the rest of a block and return a fallback value.",
        benefit: "Lets the program recover from a specific error and give a useful fallback.",
        useCase: "Show that a survey has no average score when nobody has responded.",
        source: `def average(total, count):
    try:
        return total / count
    except ZeroDivisionError:
        print("There are no items to average.")
        return None
`,
        entry: "average",
        call: `average(12, 0)`,
        defaultInputLabel: "Zero items",
        scenarios: [
            { label: "Three items", call: `average(12, 3)` },
        ],
        time: "O(1)",
        space: "O(1)",
        input: "Assume the numbers fit in fixed-size arithmetic.",
        reason: "The function tries one division. If it fails, the handler prints one message and returns None.",
    },
    {
        id: "fixed-window",
        inputSizes: [["numbers", "n", "item"]],
        label: "Fixed-size sliding window",
        group: "Algorithm patterns",
        summary: "Add up a fixed-size group, then slide it one position by subtracting the item that leaves and adding the one that enters.",
        benefit: "Reuses the previous sum as the window moves.",
        useCase: "Find the busiest seven-day period in daily sales data.",
        source: `def largest_window_sum(numbers, width):
    if width < 1 or width > len(numbers):
        return None

    window_sum = 0
    for index in range(width):
        window_sum += numbers[index]
    best = window_sum

    for right in range(width, len(numbers)):
        left = right - width
        outgoing = numbers[left]
        incoming = numbers[right]
        window_sum -= outgoing
        window_sum += incoming
        if window_sum > best:
            best = window_sum
    return best
`,
        entry: "largest_window_sum",
        call: "largest_window_sum([2, 1, 5, 1, 3, 2], 3)",
        defaultInputLabel: "Three items at a time",
        scenarios: [
            { label: "Two items at a time", call: "largest_window_sum([2, 1, 5, 1, 3, 2], 2)" },
            { label: "All negative numbers", call: "largest_window_sum([-4, -2, -3, -1], 2)" },
        ],
        time: "O(n)",
        space: "O(1)",
        input: "n is the number of items. width is how many items must be in a group.",
        reason: "The first group is added once. Each shift reuses that sum by removing one item and adding one item.",
    },
    {
        id: "variable-window",
        inputSizes: [["text", "n", "character"]],
        label: "Variable-size sliding window",
        group: "Algorithm patterns",
        summary: "Grow a group of letters to the right. When a letter repeats, move the left edge until the group is unique again.",
        benefit: "Adjusts the window as the condition changes and avoids starting over at each position.",
        useCase: "Find the longest stretch of visits where no customer appears twice.",
        source: `def longest_unique(text):
    seen = set()
    left = 0
    best = 0
    for right, letter in enumerate(text):
        while letter in seen:
            seen.remove(text[left])
            left += 1
        seen.add(letter)
        width = right - left + 1
        if width > best:
            best = width
    return best
`,
        entry: "longest_unique",
        call: 'longest_unique("abcaeb")',
        timeLabel: "Expected time",
        time: "O(n)",
        space: "O(n)",
        input: "n is the number of characters. Assume set operations take constant time on average.",
        reason: "Each character enters once and can leave once. The set can grow to the size of the input.",
    },
    {
        id: "two-pointers",
        inputSizes: [["numbers", "n", "item"]],
        label: "Two pointers",
        group: "Algorithm patterns",
        summary: "Start at both ends of a sorted list. Move the left or right pointer depending on whether the sum is too small or too large.",
        benefit: "Rules out several pairs at once by using the order of a sorted list.",
        useCase: "Find two items whose prices add up to a gift card balance.",
        source: `def find_pair(numbers, target):
    left = 0
    right = len(numbers) - 1
    while left < right:
        pair_sum = numbers[left] + numbers[right]
        if pair_sum == target:
            return [left, right]
        if pair_sum < target:
            left += 1
        else:
            right -= 1
    return None
`,
        entry: "find_pair",
        call: "find_pair([1, 2, 4, 7, 11], 9)",
        time: "O(n)",
        space: "O(1)",
        input: "n is the number of items in the sorted list.",
        reason: "Each unsuccessful check eliminates one position by moving one pointer inward.",
    },
    {
        id: "prefix-sums",
        inputSizes: [["numbers", "n", "item"], ["ranges", "q", "range"]],
        label: "Prefix sums",
        group: "Algorithm patterns",
        summary: "Save a total at each position. Subtract two saved totals to find the sum of a range.",
        benefit: "Answers many range-total questions after adding up the data once.",
        useCase: "Get total sales for different date ranges in a report.",
        source: `def range_totals(numbers, ranges):
    prefix = [0]
    for number in numbers:
        prefix.append(prefix[-1] + number)

    answers = []
    for left, right in ranges:
        answers.append(prefix[right + 1] - prefix[left])
    return answers
`,
        entry: "range_totals",
        call: "range_totals([3, 5, 2, 8], [(0, 2), (1, 3)])",
        time: "O(n + q)",
        space: "O(n) extra",
        input: "n is the number of items. q is the number of inclusive index ranges. Extra space excludes the returned answers.",
        reason: "Build the saved totals in one pass, then answer each range using two lookups and one subtraction.",
    },
    {
        id: "linear-search",
        inputSizes: [["numbers", "n", "item"]],
        label: "Linear search",
        group: "Search and sort",
        summary: "Check items from left to right. Stop at the first match or return -1 if you reach the end.",
        benefit: "Works on unsorted data and stops as soon as it finds a match.",
        useCase: "Find a name in a sign-up list ordered by arrival time.",
        source: `def linear_search(numbers, target):
    for index, number in enumerate(numbers):
        if number == target:
            return index
    return -1
`,
        entry: "linear_search",
        call: "linear_search([8, 2, 5, 2], 5)",
        time: "O(n)",
        space: "O(1)",
        input: "n is the number of items in the list.",
        reason: "A missing target needs one check per item. Only the current position and item are needed.",
    },
    {
        id: "insertion-sort",
        inputSizes: [["numbers", "n", "item"]],
        label: "Insertion sort",
        group: "Search and sort",
        summary: "Grow the sorted part of the list one item at a time by shifting larger values to the right.",
        benefit: "Works well for small lists or lists that are already nearly sorted.",
        useCase: "Put a small hand of playing cards in order as you draw them.",
        source: `def insertion_sort(numbers):
    for index in range(1, len(numbers)):
        item = numbers[index]
        position = index - 1
        while position >= 0 and numbers[position] > item:
            numbers[position + 1] = numbers[position]
            position -= 1
        numbers[position + 1] = item
    return numbers
`,
        entry: "insertion_sort",
        call: "insertion_sort([5, 2, 4, 1])",
        time: "O(n²)",
        space: "O(1)",
        input: "n is the number of items in the list. The function edits that list in place.",
        reason: "With descending input, each new item can shift every item in the sorted part.",
    },
    {
        id: "stack",
        inputSizes: [["text", "n", "character"]],
        label: "Stack",
        group: "Data structures",
        summary: "Put each opening parenthesis on the stack. Each closing parenthesis removes the most recent opening.",
        benefit: "Keeps the latest unfinished item ready to handle first.",
        useCase: "Check that parentheses are balanced in a formula editor.",
        source: `def parentheses_match(text):
    stack = []
    for index, character in enumerate(text):
        if character == "(":
            stack.append(index)
        elif character == ")":
            if not stack:
                return False
            stack.pop()
    return len(stack) == 0
`,
        entry: "parentheses_match",
        call: 'parentheses_match("(()())")',
        defaultInputLabel: "Balanced parentheses",
        scenarios: [{ label: "Unclosed parenthesis", call: 'parentheses_match("(()")' }],
        time: "O(n)",
        space: "O(n)",
        input: "n is the number of characters. Characters other than parentheses are ignored.",
        reason: "Every character is visited once. In the worst case all opening positions stay on the stack.",
    },
    {
        id: "queue",
        inputSizes: [["names", "n", "name"]],
        label: "Queue",
        group: "Data structures",
        summary: "Add names to the back, then serve them from the front. The first person added is the first one served.",
        benefit: "Processes items in the order they arrived.",
        useCase: "Serve support requests in first-come, first-served order.",
        source: `from collections import deque

def serve_queue(names):
    queue = deque()
    for name in names:
        queue.append(name)

    served = []
    while queue:
        next_person = queue.popleft()
        served.append(next_person)
    return served
`,
        entry: "serve_queue",
        call: 'serve_queue(["Ada", "Ben", "Cam"])',
        time: "O(n)",
        space: "O(n)",
        input: "n is the number of people.",
        reason: "A deque can add at the back and remove at the front in constant time. The queue can hold all n names.",
    },
    {
        id: "linked-list",
        label: "Singly linked list",
        group: "Data structures",
        summary: "Start at the first node and follow each next link. A node keeps a value and a link to the next node.",
        benefit: "Lets you follow the sequence by reading each node’s next link.",
        useCase: "Walk from one item to the next in a linked playlist.",
        source: `def read_nodes(head):
    values = []
    current = head
    while current is not None:
        values.append(current["value"])
        current = current["next"]
    return values
`,
        entry: "read_nodes",
        call: 'read_nodes({"value": 10, "next": {"value": 20, "next": {"value": 30, "next": None}}})',
        time: "O(n)",
        space: "O(1) extra",
        input: "n is the number of nodes. Extra space excludes the returned list.",
        reason: "The function visits one node at a time and stores just one current link while walking the chain.",
    },
    {
        id: "doubly-linked-list",
        label: "Doubly linked list",
        group: "Data structures",
        summary: "Each node has a link to the next node and to the previous node. Choose a link to walk forward or backward.",
        benefit: "You can go back one node without restarting from the first node.",
        useCase: "Move to the next or previous track in a playlist.",
        source: `def read_doubly_linked(nodes, start, link):
    values = []
    current = start
    while current is not None:
        node = nodes[current]
        values.append(node["value"])
        current = node[link]
    return values
`,
        entry: "read_doubly_linked",
        call: 'read_doubly_linked([{"value": 10, "next": 1, "previous": None}, {"value": 20, "next": 2, "previous": 0}, {"value": 30, "next": None, "previous": 1}], 2, "previous")',
        scenarios: [
            { label: "Walk forward", call: 'read_doubly_linked([{"value": 10, "next": 1, "previous": None}, {"value": 20, "next": 2, "previous": 0}, {"value": 30, "next": None, "previous": 1}], 0, "next")' },
        ],
        defaultInputLabel: "Walk backward",
        time: "O(n)",
        space: "O(1) extra",
        input: "Each link is an index into nodes or None at the end. n is the number of nodes visited. Extra space excludes the returned list.",
        reason: "The loop follows one link per node until it reaches the end in the chosen direction.",
    },
    {
        id: "circular-linked-list",
        label: "Circular linked list",
        group: "Data structures",
        summary: "The last node links back to the first. Follow each link and stop when you reach the starting node again.",
        benefit: "You can cycle through items repeatedly without resetting a separate index.",
        useCase: "Give each person one turn in a game, then come back to the first player.",
        source: `def read_circular_list(nodes, head):
    values = []
    current = head
    while current is not None and (not values or current != head):
        node = nodes[current]
        values.append(node["value"])
        current = node["next"]
    return values
`,
        entry: "read_circular_list",
        call: 'read_circular_list([{"value": "Ada", "next": 1}, {"value": "Ben", "next": 2}, {"value": "Cam", "next": 0}], 0)',
        defaultInputLabel: "Three nodes",
        scenarios: [
            { label: "One node", call: 'read_circular_list([{"value": "Ada", "next": 0}], 0)' },
            { label: "Empty list", call: "read_circular_list([], None)" },
        ],
        time: "O(n)",
        space: "O(1) extra",
        input: "Links are indices into nodes. n is the number of nodes in the ring. Extra space excludes the returned list.",
        reason: "The loop visits the starting node when values is empty. After one lap, the current index matches head again, so the loop stops.",
    },
    {
        id: "frequency-map",
        inputSizes: [["items", "n", "item"]],
        label: "Frequency map",
        group: "Data structures",
        summary: "Use each item as a dictionary key and keep a count under that key.",
        benefit: "Keeps one count per distinct item instead of storing each occurrence.",
        useCase: "Count how many orders each product received.",
        source: `def count_items(items):
    counts = {}
    for item in items:
        previous_count = counts.get(item, 0)
        counts[item] = previous_count + 1
    return counts
`,
        entry: "count_items",
        call: 'count_items(["a", "b", "a", "c", "b", "a"])',
        timeLabel: "Expected time",
        time: "O(n)",
        space: "O(k)",
        input: "n is the number of items and k is the number of distinct items. Assume dictionary lookups take constant time on average.",
        reason: "Each item updates one entry. The dictionary needs one entry per distinct item.",
    },
    {
        id: "breadth-first",
        label: "Breadth-first search",
        group: "Data structures",
        summary: "Use a queue to visit nearby nodes before farther ones. Mark each node when it joins the queue so it is visited only once.",
        benefit: "Visits the nearest nodes first, which helps find paths with the fewest steps.",
        useCase: "Find the fewest transfers between stations in an unweighted transit network.",
        source: `from collections import deque

def breadth_first(graph, start):
    queue = deque([start])
    seen = {start}
    order = []
    while queue:
        current = queue.popleft()
        order.append(current)
        for neighbor in graph[current]:
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append(neighbor)
    return order
`,
        entry: "breadth_first",
        call: 'breadth_first({"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": []}, "A")',
        timeLabel: "Expected time",
        time: "O(v + e)",
        space: "O(v)",
        input: "v is the number of reachable nodes and e is the number of links they have. Assume set and dictionary operations take constant time on average.",
        reason: "Each reachable node enters the queue once, and its outgoing links are checked once when that node is removed.",
    },
]

export function matchingLesson(source, entry) {
    return pythonLessons.find(lesson => lesson.source.trim() === source.trim() && lesson.entry === entry)
}

export function lessonSource(lesson, call = lesson.call) {
    return lesson.source.trimEnd() + "\n\n" + call.trim()
}

export function lessonForSource(source) {
    return pythonLessons.find(lesson => {
        const definition = lesson.source.trim()
        const code = source.trim()
        if (!code.startsWith(definition + "\n")) return false
        const call = code.slice(definition.length).trimStart()
        return call.match(/^([a-zA-Z_]\w*)\s*\(/)?.[1] === lesson.entry
    })
}

export const pythonLessonGroups = Object.fromEntries(
    [...new Set(pythonLessons.map(lesson => lesson.group ?? "Python basics"))].map(group =>
        [group, pythonLessons.filter(lesson => (lesson.group ?? "Python basics") === group)]),
)
