import * as vscode from "vscode";
import OpenAI from "openai";

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    "copilotGenIA.chat",
    async () => {
      const config = vscode.workspace.getConfiguration("copilotGenIA");
      const apiKey = config.get<string>("apiKey");
      const model = config.get<string>("model") || "gpt-5.1";

      if (!apiKey) {
        vscode.window.showErrorMessage("Configure sua API Key em: Settings → Copilot GenIA → API Key");
        return;
      }

      const client = new OpenAI({ apiKey });

      const editor = vscode.window.activeTextEditor;
      const selection = editor?.selection;
      const selectedText =
        editor && selection && !selection.isEmpty
          ? editor.document.getText(selection)
          : "";

      const prompt = await vscode.window.showInputBox({
        title: "Pergunta para o Copilot GenIA",
        placeHolder: "Ex: Explique esse código, refatore, gere testes...",
        validateInput: (value) =>
          value.trim().length === 0 ? "Digite algo" : undefined
      });

      if (!prompt) return;

      const message = selectedText
        ? `${prompt}\n\nCódigo selecionado:\n${selectedText}`
        : prompt;

      vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "Copilot GenIA pensando...",
          cancellable: false
        },
        async () => {
          try {
            const completion = await client.chat.completions.create({
              model,
              messages: [
                {
                  role: "system",
                  content:
                    "Você é o Copilot GenIA, um assistente especialista em programação. Gere respostas objetivas, com foco em código limpo, testes e boas práticas."
                },
                {
                  role: "user",
                  content: message
                }
              ]
            });

            const answer =
              completion.choices[0]?.message?.content?.toString() ?? "";

            const doc = await vscode.workspace.openTextDocument({
              content: answer,
              language: editor?.document.languageId ?? "markdown"
            });

            vscode.window.showTextDocument(doc);
          } catch (error: any) {
            vscode.window.showErrorMessage(`Erro na API: ${error.message}`);
          }
        }
      );
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
