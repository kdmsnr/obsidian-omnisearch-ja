# frozen_string_literal: true

require 'minitest/autorun'
require 'rake'
load File.expand_path('../Rakefile', __dir__)

class InstallJaTest < Minitest::Test
  ORIGINAL = 'vault/.obsidian/plugins/omnisearch'
  JA = 'vault/.obsidian/plugins/omnisearch-ja'

  def with_vault(upstream: true)
    previous = ENV.values_at('VAULT', 'RELOAD')
    Dir.mktmpdir do |dir|
      Dir.chdir(dir) do
        ENV['VAULT'] = File.expand_path('vault')
        ENV['RELOAD'] = '0'
        FileUtils.mkdir_p(['vault/.obsidian', 'dist'])
        build('1.33.0')
        if upstream
          FileUtils.mkdir_p(ORIGINAL)
          FileUtils.cp('manifest.json', ORIGINAL)
          File.write("#{ORIGINAL}/main.js", 'original')
          File.write("#{ORIGINAL}/styles.css", 'original')
        end
        capture_io { yield }
      end
    end
  ensure
    ENV['VAULT'], ENV['RELOAD'] = previous
  end

  def build(version)
    source = { id: 'omnisearch', name: 'Omnisearch', version: version }
    File.write('manifest.json', source.to_json)
    File.write('dist/manifest.json', source.merge(id: 'omnisearch-ja', name: 'Omnisearch JA').to_json)
    File.write('dist/main.js', "/* ja-substring-v1 #{version} */")
    File.write('dist/styles.css', "/* #{version} */")
  end

  def files(dir)
    Dir.children(dir).to_h { |name| [name, File.read(File.join(dir, name))] }
  end

  def test_copies_settings_only_once_and_leaves_original_untouched
    with_vault do
      File.write("#{ORIGINAL}/data.json", '{"useCache":true}')
      original = files(ORIGINAL)
      first_build = files('dist')
      install_ja
      assert_equal first_build.merge('data.json' => original.fetch('data.json')), files(JA)
      assert_equal original, files(ORIGINAL)

      File.write("#{JA}/data.json", '{"useCache":false}')
      build('1.34.0')
      install_ja
      assert_equal files('dist').merge('data.json' => '{"useCache":false}'), files(JA)
      assert_equal original, files(ORIGINAL)
      assert_equal [first_build], Dir.glob('.omnisearch-backups/*').map { |dir| files(dir) }
    end
  end

  def test_fresh_vault_and_reinstall_without_upstream
    with_vault(upstream: false) do
      install_ja
      assert_equal files('dist'), files(JA)
      refute File.exist?(ORIGINAL)
      install_ja
      assert_equal files('dist'), files(JA)
      assert_empty Dir.glob('.omnisearch-backups/*')
    end
  end

  def test_refuses_to_overwrite_a_different_plugin
    with_vault do
      FileUtils.cp_r(ORIGINAL, JA)
      before = files(JA)
      assert_raises(SystemExit) { install_ja }
      assert_equal before, files(JA)
    end
  end
end
