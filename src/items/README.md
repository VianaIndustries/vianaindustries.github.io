# Adding content

Add one Markdown file (`.md`) to a category folder under `src/items`:

- `apps` — apps
- `projects` — projects
- `lessons` — lessons
- `devlogs` — dev logs

You can use the site's lowercase fields (`title`, `date`, `image`) or Obsidian's `Title`, `CreatedDate`, and `Cover` fields. The category is inferred from the folder, so a file in `projects` is a project. `description` is optional and is generated from the body when omitted. Write the post body below the closing `---`.

For Obsidian images, copy the referenced image files into `src/assets`. A cover such as `Cover: "[[Pasted image.jpg]]"` and body embeds such as `![[Pasted image.jpg]]` will then point to `/assets/Pasted%20image.jpg` on the site. The image files themselves must be present in `src/assets` to be published.

The development server watches these files and rebuilds the site when you save changes.
