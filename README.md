# Image annotation for Mechanical Turk

[**Download both templates**](https://github.com/mikelmh025/Mturk_annotation_page/archive/refs/heads/master.zip) · [Multiple choice](annotation.html) · [Single choice](turk_qualification_check_page.html)

Select images, revisit answers and inspect the final JSON. The two sample tasks draw their shapes locally. They run without an account or external image service.

## Pick a template

| Template | Task | Configuration |
| --- | --- | --- |
| [annotation.html](annotation.html) | Choose several images that match a description | `instruction`, `task`, `examples` |
| [turk_qualification_check_page.html](turk_qualification_check_page.html) | Compare a reference with several options and choose one | `instruction_1`, `instruction_2`, `example`, `options` |

Download the repository and open either file in your browser. Keep [task.js](task.js) and [task.css](task.css) beside the templates, or run `python3 pack.py` to create standalone HTML files in `dist/`.

## Customize a batch

Replace the sample data and `start` call at the end of the HTML. Use plain text for instructions. Keys in `examples` or `options` are the answer IDs. The second argument sets the minimum for multiple choice.

```js
const input_dict = [{
  instruction: 'Which items are red?',
  task: 'Choose at least two.',
  examples: { A: 'a.jpg', B: 'b.jpg', C: 'c.jpg' }
}];
start(input_dict, 2);
```

On the final task, **View JSON** shows the selected IDs and cumulative time in milliseconds for each group. Going back preserves selections. Timing pauses while the tab is hidden. Use **Download JSON** to save the displayed result. Changing a selection invalidates the previous export.

```json
{"timer":{"group1":4200},"answer":{"group1":["A","C"]}}
```

Image options become selectable as they load. Navigation waits for the current task’s images. If an image fails, its choice is disabled and removed from any retained answer. A failed reference image or too few usable choices blocks completion.

## Test offline

Run `node --test test_task.cjs` with Node.js 18 or newer. The tests simulate the page controls, image load events and clock. They check selection limits, navigation, local JSON, hidden-tab timing and submission guards without contacting MTurk.

## Hosted tasks

The examples run in preview mode. For a hosted MTurk ExternalQuestion, replace the sample data, use HTTPS image URLs and set the third argument of `start` to `true` in your own deployment. The page only submits with an accepted assignment ID and a recognized MTurk destination. It posts `assignmentId` and the serialized `result` to the external submission endpoint. Test your configuration in the requester sandbox first.

The [Gemma captioning script](gemma3_smiski.py) is independent of the browser templates.

## License

MIT License
