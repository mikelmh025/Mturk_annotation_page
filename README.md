# Image annotation for Mechanical Turk

[**Try multiple choice**](https://mikelmh025.github.io/Mturk_annotation_page/annotation.html) · [**Try single choice**](https://mikelmh025.github.io/Mturk_annotation_page/turk_qualification_check_page.html)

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

On the final task, **View JSON** shows the selected IDs and cumulative time in milliseconds for each group. Going back preserves selections.

```json
{"timer":{"group1":4200},"answer":{"group1":["A","C"]}}
```

## Hosted tasks

The examples run in preview mode. For a hosted MTurk ExternalQuestion, replace the sample data, use HTTPS image URLs and set the third argument of `start` to `true` in your own deployment. The page only submits with an accepted assignment ID and a recognized MTurk destination. It posts `assignmentId` and the serialized `result` to the external submission endpoint. Test your configuration in the requester sandbox first.

The [Gemma captioning script](gemma3_smiski.py) is independent of the browser templates.

## License

MIT License
